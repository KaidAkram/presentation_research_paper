param(
    [string]$Repository = "KaidAkram/presentation_research_paper"
)
$ErrorActionPreference = "Stop"
$projectRoot = Split-Path -Parent $PSScriptRoot

function Invoke-Checked {
    param([string]$Program, [string[]]$Arguments)
    & $Program @Arguments
    if ($LASTEXITCODE -ne 0) {
        throw "$Program failed with exit code $LASTEXITCODE."
    }
}

function Invoke-Probe {
    param([string]$Program, [string[]]$Arguments)
    $prev = $ErrorActionPreference
    $ErrorActionPreference = "Continue"
    try {
        $out = & $Program @Arguments 2>$null
        return [pscustomobject]@{
            ExitCode = $LASTEXITCODE
            Output   = $out
        }
    } finally {
        $ErrorActionPreference = $prev
    }
}

$authProbe = Invoke-Probe gh @("auth", "status", "--hostname", "github.com")
if ($authProbe.ExitCode -ne 0 -and ($env:GH_TOKEN -or $env:GITHUB_TOKEN)) {
    Write-Host "Diagnosed invalid GH_TOKEN/GITHUB_TOKEN environment override; clearing env token for this publish run to use stored gh credential."
    Remove-Item Env:GH_TOKEN -ErrorAction SilentlyContinue
    Remove-Item Env:GITHUB_TOKEN -ErrorAction SilentlyContinue
}

Invoke-Checked gh @("auth", "status", "--hostname", "github.com")
Invoke-Checked gh @("auth", "setup-git", "--hostname", "github.com")

$checkout = Join-Path $projectRoot ("tmp/publish-" + [guid]::NewGuid().ToString("N"))
New-Item -ItemType Directory -Force (Split-Path -Parent $checkout) | Out-Null
Invoke-Checked gh @("repo", "clone", $Repository, $checkout)

# Copy the complete project into a fresh checkout so existing remote history is retained.
& robocopy $projectRoot $checkout /E /XD .git node_modules dist artifacts tmp memory __pycache__ .agents .codex .aws .gemini /XF *.log *.tsbuildinfo *.pyc .env .env.* /NFL /NDL /NJH /NJS
if ($LASTEXITCODE -ge 8) { throw "Project copy failed (robocopy exit $LASTEXITCODE)." }

# Remove files deleted locally inside synced project directories while leaving .git and root remote metadata intact.
foreach ($syncDir in @("src", "public", "docs", "tools", "vendor")) {
    $destSub = Join-Path $checkout $syncDir
    if (Test-Path $destSub) {
        Get-ChildItem -Path $destSub -Recurse -File | ForEach-Object {
            $rel = $_.FullName.Substring($checkout.Length).TrimStart('\', '/')
            if (-not (Test-Path (Join-Path $projectRoot $rel))) {
                Remove-Item -Force $_.FullName
            }
        }
    }
}

$identity = & gh api user | ConvertFrom-Json
if ($LASTEXITCODE -ne 0) { throw "Could not read the authenticated GitHub user." }

Push-Location $checkout
try {
    Invoke-Checked git @("config", "user.name", $identity.login)
    Invoke-Checked git @("config", "user.email", "$($identity.id)+$($identity.login)@users.noreply.github.com")

    # Configure GitHub Pages source as GitHub Actions before pushing so the workflow can deploy immediately.
    $pagesProbe = Invoke-Probe gh @("api", "repos/$Repository/pages", "--silent")
    if ($pagesProbe.ExitCode -eq 0) {
        Invoke-Checked gh @("api", "--method", "PUT", "repos/$Repository/pages", "-f", "build_type=workflow")
    } else {
        Invoke-Checked gh @("api", "--method", "POST", "repos/$Repository/pages", "-f", "build_type=workflow")
    }

    Invoke-Checked git @("add", "--all")
    $diffProbe = Invoke-Probe git @("diff", "--cached", "--quiet")
    if ($diffProbe.ExitCode -eq 1) {
        Invoke-Checked git @("commit", "-m", "Publish interactive 18-slide research presentation with GitHub Pages")
    }
    $branch = (& git branch --show-current).Trim()
    if (-not $branch) { throw "The checkout has no active branch." }
    $commit = (& git rev-parse HEAD).Trim()

    Invoke-Checked git @("push", "--set-upstream", "origin", $branch)
    Write-Host "Pushed commit $commit to $Repository ($branch)."

    # A push to main/master already starts deployment. Dispatch covers other default branches.
    if ($branch -notin @("main", "master")) {
        Invoke-Checked gh @("workflow", "run", "deploy.yml", "--repo", $Repository, "--ref", $branch)
    }

    $runId = $null
    for ($attempt = 0; $attempt -lt 15; $attempt++) {
        Start-Sleep -Seconds 4
        $runsProbe = Invoke-Probe gh @("run", "list", "--repo", $Repository, "--workflow", "deploy.yml", "--branch", $branch, "--commit", $commit, "--limit", "1", "--json", "databaseId")
        if ($runsProbe.ExitCode -eq 0 -and $runsProbe.Output) {
            $runs = ($runsProbe.Output -join "`n") | ConvertFrom-Json
            if ($runs -and $runs.Count -gt 0 -and $runs[0].databaseId) {
                $runId = $runs[0].databaseId.ToString()
                break
            }
        }
    }
    if (-not $runId) {
        throw "Push succeeded ($commit), but Actions run for deploy.yml did not register within 60s."
    }

    Write-Host "Watching GitHub Actions run $runId..."
    Invoke-Checked gh @("run", "watch", $runId, "--repo", $Repository, "--exit-status")
    Invoke-Checked gh @("api", "repos/$Repository/pages", "--jq", ".html_url")
} finally {
    Pop-Location
    Remove-Item -Recurse -Force $checkout -ErrorAction SilentlyContinue
}
