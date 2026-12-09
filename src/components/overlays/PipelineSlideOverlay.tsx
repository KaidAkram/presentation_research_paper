import { ChevronLeft, ChevronRight } from 'lucide-react';
import { PIPELINE_STAGES } from '../../data/pipeline';
import type { SlideMeta } from '../../data/slides';
import { usePipelineStory } from '../scenes3d/PipelineStory';
import { TopBanner } from './SharedUI';
import { CaptureEvidencePanel } from './CaptureEvidencePanel';

export function PipelineSlideOverlay({slide,onOpenProof}:{slide:SlideMeta;onOpenProof:(index?:number)=>void}){
  const story=usePipelineStory(),exiting=story.motion.phase==='exit';
  return <div className={'pipeline-slide relative h-full pt-4 '+(exiting?'pipeline-exiting':story.motion.phase==='enter'?'pipeline-entering':'')}>
    <div className="pipeline-header"><TopBanner slide={slide} onOpenProof={onOpenProof} secondaryProof={{label:'SEC. IV-B/C FILTERS',targetIndex:1}} /></div>
    {story.motion.phase==='enter'&&<p key={story.motion.startedAt} className="pipeline-reveal-subtitle">Six stages. One coordinated workflow.</p>}
    <button className="pipeline-chevron pipeline-chevron-left" aria-label={story.stage===0?'Back to Slide 6':'Previous pipeline stage'} onClick={story.previous}><ChevronLeft size={28} /></button>
    <button className="pipeline-chevron pipeline-chevron-right" aria-label={exiting?'Skip transition to Slide 8':story.stage===5?'Complete pipeline and continue to Slide 8':'Next pipeline stage'} onClick={story.next}><ChevronRight size={28} /></button>
    <section key={story.motion.phase==='enter'?story.motion.startedAt:'caption'} className="pipeline-caption" aria-label="Active pipeline stage">
      <div className="pipeline-step-line">
        <span className="pipeline-step-pill"><strong>{String(story.stage+1).padStart(2,'0')}</strong><span>/ 06</span></span>
        <div className="pipeline-progress" aria-label="Pipeline stage selection">
          {PIPELINE_STAGES.map((item,index)=><button key={item.title} aria-label={`Select pipeline stage ${index+1}: ${item.title}`} aria-current={story.stage===index?'step':undefined} onClick={()=>story.select(index)} className={story.stage===index?'active':''} />)}
        </div>
      </div>
      <div className="pipeline-caption-stack" role="status" aria-live="polite" aria-atomic="true">
        {PIPELINE_STAGES.map((item,index)=><div key={item.title} className={'pipeline-copy '+(story.stage===index?'active':'')} aria-hidden={story.stage!==index}>
          <h2>{item.title}</h2><p>{item.subtitle}</p>
        </div>)}
      </div>
    </section>
    {exiting&&<div className="pipeline-capture-preview"><CaptureEvidencePanel /></div>}
  </div>;
}
