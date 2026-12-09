import { createContext, useContext } from 'react';
import type { PipelineMotion } from '../../data/pipeline';

export interface PipelineStoryState {
  view:number;
  stage:number;
  prepared:boolean;
  motion:PipelineMotion;
  select:(stage:number)=>void;
  next:()=>void;
  previous:()=>void;
  onPrepared:()=>void;
}
export const PipelineStoryContext=createContext<PipelineStoryState>({
  view:1,stage:0,prepared:false,motion:{phase:'rest',startedAt:0,fromSlide:1},
  select:()=>{},next:()=>{},previous:()=>{},onPrepared:()=>{},
});
export const usePipelineStory=()=>useContext(PipelineStoryContext);
