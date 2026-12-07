import React from 'react';
import { SlideMeta } from '../data/slides';
import { PresentationInteractiveState } from './Scene3D';
import { Act1Overlays } from './overlays/Act1Overlays';
import { Act2Overlays } from './overlays/Act2Overlays';
import { Act3Overlays } from './overlays/Act3Overlays';
import { Act4Overlays } from './overlays/Act4Overlays';

interface SlideOverlaysProps {
  slide: SlideMeta;
  beatTime: number;
  interactive: PresentationInteractiveState;
  setInteractive: React.Dispatch<React.SetStateAction<PresentationInteractiveState>>;
  pipelineStagePinned: boolean;
  onSelectPipelineStage: (stageIdx: number) => void;
  onTogglePipelineAuto: () => void;
  activeDishPinned: boolean;
  onSelectDish: (dishIdx: number) => void;
  onToggleDishAuto: () => void;
  onOpenProof: (targetIndex?: number) => void;
}

export const SlideOverlays: React.FC<SlideOverlaysProps> = ({
  slide,
  beatTime,
  interactive,
  setInteractive,
  pipelineStagePinned,
  onSelectPipelineStage,
  onTogglePipelineAuto,
  activeDishPinned,
  onSelectDish,
  onToggleDishAuto,
  onOpenProof,
}) => {
  return (
    <div data-slide={slide.id} className="slide-overlay pointer-events-none fixed inset-0 z-20 px-6 sm:px-10">
      <div className="mx-auto h-full max-w-[1680px]">
        {slide.act === 1 && (
          <Act1Overlays
            slide={slide}
            beatTime={beatTime}
            interactive={interactive}
            setInteractive={setInteractive}
          />
        )}
        {slide.act === 2 && (
          <Act2Overlays
            slide={slide}
            beatTime={beatTime}
            interactive={interactive}
            setInteractive={setInteractive}
            pipelineStagePinned={pipelineStagePinned}
            onSelectPipelineStage={onSelectPipelineStage}
            onTogglePipelineAuto={onTogglePipelineAuto}
            onOpenProof={onOpenProof}
          />
        )}
        {slide.act === 3 && (
          <Act3Overlays
            slide={slide}
            beatTime={beatTime}
            interactive={interactive}
            setInteractive={setInteractive}
            activeDishPinned={activeDishPinned}
            onSelectDish={onSelectDish}
            onToggleDishAuto={onToggleDishAuto}
            onOpenProof={onOpenProof}
          />
        )}
        {slide.act === 4 && (
          <Act4Overlays
            slide={slide}
            beatTime={beatTime}
            interactive={interactive}
            setInteractive={setInteractive}
            onOpenProof={onOpenProof}
          />
        )}
      </div>
    </div>
  );
};
