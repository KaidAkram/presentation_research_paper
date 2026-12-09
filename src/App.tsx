import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { PIPELINE_ENTER_MS, PIPELINE_EXIT_MS, type PipelineMotion } from './data/pipeline';
import { PipelineStoryContext } from './components/scenes3d/PipelineStory';
import { SLIDES, PAPER_META } from './data/slides';
import { getProofTargetsForSlide } from './data/paperProofTargets';
import { PresentationInteractiveState, Scene3D } from './components/Scene3D';
import { SlideOverlays } from './components/SlideOverlays';
import { PresentationHUD } from './components/PresentationHUD';
import { OverviewModal } from './components/OverviewModal';
import { PaperProofModal } from './components/overlays/PaperProofModal';
import { PresentationTimelineProvider } from './components/scenes3d/PresentationTimeline';

export function App() {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [replayGen, setReplayGen] = useState(0);
  const [cameraResetGen, setCameraResetGen] = useState(0);
  const [beatTime, setBeatTime] = useState(0);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [modalMode, setModalMode] = useState<'overview' | 'shortcuts' | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);

  // Preserve a presenter-selected dish on Slide 12.
  const [activeDishPinned, setActiveDishPinned] = useState(false);

  const [proofSettled, setProofSettled] = useState(false);
  const [webglActive, setWebglActive] = useState(true);

  const [interactive, setInteractive] = useState<PresentationInteractiveState>({
    activePrimitiveParam: 'all',
    hoverPrimitiveParam: null,
    gaussianStage: 0,
    mathStep: 2,
    pipelineStage: 0,
    shDegree: 2,
    opacityThreshold: 0.005,
    activeDish: 0,
    ablationToggles: {
      uint8: true,
      mask: true,
      lpips: true,
      compress: true,
    },
    activeFailureMode: null,
    scaleTilt: 0.04,
    proofOpen: false,
    proofTargetIndex: 0,
    showFig2Modal: false,
  });

  const currentSlide = SLIDES[currentIndex];
  const [pipelinePrepared,setPipelinePrepared]=useState(false);
  const [pipelineMotion,setPipelineMotion]=useState<PipelineMotion>({phase:'rest',startedAt:0,fromSlide:1});
  const navigation=useRef({index:currentIndex,motion:pipelineMotion});
  navigation.current={index:currentIndex,motion:pipelineMotion};
  const onPipelinePrepared=useCallback(()=>{
    setPipelinePrepared(true);
    if(navigation.current.index===6&&navigation.current.motion.phase==='enter'){
      setPipelineMotion(previous=>({...previous,startedAt:performance.now()}));
    }
  },[]);

  const jumpTo = useCallback((idx: number, motion?:PipelineMotion) => {
    const clamped = Math.max(0, Math.min(SLIDES.length - 1, idx));
    const fromSlide=navigation.current.index+1;
    const now=performance.now();
    setPipelineMotion(motion??{phase:clamped===6&&fromSlide!==8?'enter':'rest',startedAt:now,handoffAt:now,fromSlide});
    setCurrentIndex(clamped);
    setBeatTime(0);
    setActiveDishPinned(false);
    setProofSettled(false);
    setInteractive((prev) => ({
      ...prev,
      proofOpen: false,
      proofTargetIndex: 0,
      showFig2Modal: false,
      activeFailureMode: null,
      pipelineStage:clamped===6?(fromSlide===8?5:0):prev.pipelineStage,
    }));
  }, []);

  const handleNext = useCallback(() => {
    if(currentIndex===6&&!interactive.proofOpen){
      if(pipelineMotion.phase==='exit'){jumpTo(7);return;}
      if(interactive.pipelineStage<5){
        setPipelineMotion({phase:'rest',startedAt:performance.now(),fromSlide:7});
        setInteractive(previous=>({...previous,pipelineStage:previous.pipelineStage+1}));
      }else setPipelineMotion({phase:'exit',startedAt:performance.now(),fromSlide:7});
      return;
    }
    if(currentIndex<SLIDES.length-1)jumpTo(currentIndex+1);
  },[currentIndex,jumpTo,interactive.pipelineStage,interactive.proofOpen,pipelineMotion.phase]);

  const handlePrev = useCallback(() => {
    if(currentIndex===6&&!interactive.proofOpen&&interactive.pipelineStage>0){
      setPipelineMotion({phase:'rest',startedAt:performance.now(),fromSlide:7});
      setInteractive(previous=>({...previous,pipelineStage:previous.pipelineStage-1}));
      return;
    }
    if(currentIndex>0)jumpTo(currentIndex-1);
  },[currentIndex,jumpTo,interactive.pipelineStage,interactive.proofOpen]);

  useEffect(()=>{
    if(currentIndex===7&&pipelineMotion.phase==='arrival'){
      const timer=window.setTimeout(()=>setPipelineMotion(previous=>({...previous,phase:'rest'})),Math.max(0,1250-(performance.now()-pipelineMotion.startedAt)));
      return()=>window.clearTimeout(timer);
    }
    if(currentIndex!==6)return;
    if(pipelineMotion.phase==='enter'&&pipelinePrepared){
      const timer=window.setTimeout(()=>setPipelineMotion(previous=>({...previous,phase:'rest'})),Math.max(0,PIPELINE_ENTER_MS-(performance.now()-pipelineMotion.startedAt)));
      return()=>window.clearTimeout(timer);
    }
    if(pipelineMotion.phase==='exit'){
      const timer=window.setTimeout(()=>jumpTo(7,{...pipelineMotion,phase:'arrival'}),Math.max(0,PIPELINE_EXIT_MS-(performance.now()-pipelineMotion.startedAt)));
      return()=>window.clearTimeout(timer);
    }
  },[currentIndex,pipelinePrepared,pipelineMotion,jumpTo]);
  useEffect(()=>{
    if(modalMode&&pipelineMotion.phase==='exit')setPipelineMotion({phase:'rest',startedAt:performance.now(),fromSlide:7});
  },[modalMode,pipelineMotion.phase]);

  const handleReplay = useCallback(() => {
    setReplayGen((g) => g + 1);
    setBeatTime(0);
    setActiveDishPinned(false);
    setProofSettled(false);
    setIsPlaying(true);
    setInteractive((prev) => ({
      ...prev,
      proofOpen: false,
      proofTargetIndex: 0,
      showFig2Modal: false,
      activeFailureMode: null,
    }));
  }, []);

  const openProof = useCallback((targetIndex?: number) => {
    if(currentIndex===6)setPipelineMotion({phase:'rest',startedAt:performance.now(),fromSlide:7});
    const targets = getProofTargetsForSlide(SLIDES[currentIndex].id);
    const defaultIdx = SLIDES[currentIndex].id === 13 ? Math.max(0, targets.findIndex((t) => t.id === 's13-table8')) : 0;
    const safeIdx = Math.max(0, Math.min(Math.max(0, targets.length - 1), targetIndex ?? defaultIdx));
    if (!targets.length) return;
    setProofSettled(false);
    setInteractive((prev) => ({
      ...prev,
      proofOpen: true,
      proofTargetIndex: safeIdx,
      showFig2Modal: false,
    }));
  }, [currentIndex]);

  const closeProof = useCallback(() => {
    setProofSettled(false);
    setInteractive((prev) => ({ ...prev, proofOpen: false }));
  }, []);

  const selectProofTargetIndex = useCallback((index: number) => {
    setProofSettled(false);
    setInteractive((prev) => ({ ...prev, proofTargetIndex: index }));
  }, []);

  const handleSelectPipelineStage = useCallback((stageIdx: number) => {
    setPipelineMotion({phase:'rest',startedAt:performance.now(),fromSlide:7});
    setInteractive((prev) => ({ ...prev, pipelineStage: Math.max(0,Math.min(5,stageIdx)) }));
  }, []);

  const handleSelectDish = useCallback((dishIdx: number) => {
    setActiveDishPinned(true);
    setInteractive((prev) => ({ ...prev, activeDish: dishIdx }));
  }, []);

  const handleToggleDishAuto = useCallback(() => {
    setActiveDishPinned((p) => !p);
  }, []);

  const toggleFullscreen = useCallback(() => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  }, []);

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const handleUiBeatTick = useCallback((slideTime: number, totalTime: number) => {
    setBeatTime(slideTime);
    setElapsedSec(totalTime);
  }, []);

  // Cycle production dishes until the presenter picks one.
  useEffect(() => {
    if (!isPlaying || interactive.proofOpen) return;
    if (currentSlide.id === 12 && !activeDishPinned && !interactive.showFig2Modal) {
      const dish = Math.floor(beatTime / 3.0) % 3;
      setInteractive((prev) =>
        prev.activeDish === dish ? prev : { ...prev, activeDish: dish }
      );
    }
  }, [
    beatTime,
    currentSlide.id,
    isPlaying,
    activeDishPinned,
    interactive.proofOpen,
    interactive.showFig2Modal,
  ]);

  // Keyboard navigation matching dexwm-talk & accessibility focus expectations
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement && e.target.type !== 'range') return;

      if (e.key === 'Escape') {
        if (modalMode) {
          setModalMode(null);
          return;
        }
        if (interactive.proofOpen) {
          closeProof();
          return;
        }
        if (interactive.showFig2Modal) {
          setInteractive((prev) => ({ ...prev, showFig2Modal: false }));
          return;
        }
        return;
      }

      if (modalMode) {
        if (e.key.toLowerCase() === 'g' || e.key.toLowerCase() === 'o') { e.preventDefault(); setModalMode(null); }
        return;
      }

      if (e.key === 'ArrowRight' || e.key === 'PageDown' || e.key.toLowerCase() === 'd') {
        if (e.target instanceof HTMLInputElement && e.target.type === 'range') return;
        e.preventDefault();
        handleNext();
      } else if (e.key === 'ArrowLeft' || e.key === 'PageUp' || e.key.toLowerCase() === 'a') {
        if (e.target instanceof HTMLInputElement && e.target.type === 'range') return;
        e.preventDefault();
        handlePrev();
      } else if (e.key === ' ') {
        e.preventDefault();
        handleNext();
      } else if (e.key.toLowerCase() === 'p') {
        e.preventDefault();
        if (interactive.proofOpen) closeProof(); else openProof();
      } else if (e.key.toLowerCase() === 'k') {
        if (e.target instanceof HTMLButtonElement && e.key === ' ') return;
        e.preventDefault();
        setIsPlaying((p) => !p);
      } else if (e.key.toLowerCase() === 'r') {
        e.preventDefault();
        setCameraResetGen((v) => v + 1);
      } else if (e.key.toLowerCase() === 'g' || e.key.toLowerCase() === 'o') {
        e.preventDefault();
        setModalMode((m) => (m === 'overview' ? null : 'overview'));
      } else if (e.key === '?') {
        e.preventDefault();
        setModalMode((m) => (m === 'shortcuts' ? null : 'shortcuts'));
      } else if (e.key.toLowerCase() === 'f') {
        e.preventDefault();
        toggleFullscreen();
      } else if (['1', '2', '3', '4'].includes(e.key)) {
        const actNum = Number(e.key) as 1 | 2 | 3 | 4;
        const idx = SLIDES.findIndex((s) => s.act === actNum);
        if (idx >= 0) jumpTo(idx);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    modalMode,
    interactive.proofOpen,
    interactive.showFig2Modal,
    closeProof,
    handleNext,
    handlePrev,
    handleReplay,
    openProof,
    jumpTo,
    toggleFullscreen,
  ]);

  const pipelineStory=useMemo(()=>({view:currentSlide.id,stage:interactive.pipelineStage,prepared:pipelinePrepared,motion:pipelineMotion,
    select:handleSelectPipelineStage,next:handleNext,previous:handlePrev,onPrepared:onPipelinePrepared}),
    [currentSlide.id,interactive.pipelineStage,pipelinePrepared,pipelineMotion,handleSelectPipelineStage,handleNext,handlePrev,onPipelinePrepared]);
  return (
    <PipelineStoryContext.Provider value={pipelineStory}>
    <PresentationTimelineProvider
      slideId={currentSlide.id}
      isPlaying={isPlaying}
      proofOpen={interactive.proofOpen}
      replayGen={replayGen}
      onUiBeatTick={handleUiBeatTick}
    >
      <div
        className="studio-background relative h-screen w-screen overflow-hidden"

      >
        {/* Signature Bookend Giant Backdrop Display Typography strictly bounded inside center protected lane */}
        {(currentSlide.id === 1) && !interactive.proofOpen && (
          <div className="pointer-events-none fixed inset-0 z-[5] flex items-center justify-center px-6 pb-10">
            <h1 className="bookend-title text-center">
              {currentSlide.id === 1 ? PAPER_META.fullTitle : currentSlide.title}
            </h1>
          </div>
        )}

        {/* Persistent Interactive 3D WebGL Stage (never remounted on Replay/Slide!) */}
        <Scene3D
          slide={currentSlide}
          beatTime={beatTime}
          interactive={interactive}
          modalOpen={modalMode !== null}
          cameraResetGen={cameraResetGen}
          onCloseProof={closeProof}
          onProofSettled={setProofSettled}
          onWebGLStatusChange={setWebglActive}
        />

        {/* Foreground Slide Overlays — preserved hidden during 3D Proof so checklists & button focus restore cleanly */}
        <div
          key={`${currentSlide.id}-${replayGen}`}
          aria-hidden={interactive.proofOpen}
          className={
            interactive.proofOpen
              ? 'pointer-events-none invisible opacity-0'
              : 'contents'
          }
        >
          <SlideOverlays
            slide={currentSlide}
            beatTime={beatTime}
            interactive={interactive}
            setInteractive={setInteractive}
            activeDishPinned={activeDishPinned}
            onSelectDish={handleSelectDish}
            onToggleDishAuto={handleToggleDishAuto}
            onOpenProof={openProof}
          />
        </div>

        {/* In-Canvas 3D Physical Paper Proof + Accessible 2D Reader Modal */}
        <PaperProofModal
          slide={currentSlide}
          open={interactive.proofOpen}
          activeTargetIndex={interactive.proofTargetIndex}
          evidenceSettled={proofSettled}
          webglFallback={!webglActive}
          onSelectTargetIndex={selectProofTargetIndex}
          onClose={closeProof}
        />

        {/* Overview Storyboard Grid & Keyboard Shortcuts Modal */}
        <OverviewModal
          mode={modalMode}
          currentIndex={currentIndex}
          onClose={() => setModalMode(null)}
          onJump={jumpTo}
        />

        {/* Minimalist Bottom HUD Chrome */}
        <PresentationHUD
          currentSlide={currentSlide}
          currentIndex={currentIndex}
          isPlaying={isPlaying}
          elapsedSec={elapsedSec}
          isFullscreen={isFullscreen}
          onPrev={handlePrev}
          onNext={handleNext}
          onTogglePlay={() => setIsPlaying((p) => !p)}
          onReplay={() => setCameraResetGen((v) => v + 1)}
          onJump={jumpTo}
          onToggleOverview={() =>
            setModalMode((m) => (m === 'overview' ? null : 'overview'))
          }
          onToggleShortcuts={() =>
            setModalMode((m) => (m === 'shortcuts' ? null : 'shortcuts'))
          }
          onToggleFullscreen={toggleFullscreen}
        />
      </div>
    </PresentationTimelineProvider>
    </PipelineStoryContext.Provider>
  );
}

export default App;
