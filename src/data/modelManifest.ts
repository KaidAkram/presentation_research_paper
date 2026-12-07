import { publicAsset } from '../publicAsset';
export type ModelKey =
  | 'dish_pizza'
  | 'dish_pasta'
  | 'dish_sandwich'
  | 'rtx_gpu'
  | 'webar_smartphone'
  | 'printed_menu'
  | 'camera_mini'
  | 'turntable_studio_rig'
  | 'boxing_ring'
  | 'balance_scale'
  | 'pointer_hand'
  | 'research_paper_stack'
  | 'paper_page_1'
  | 'paper_page_2'
  | 'paper_page_3'
  | 'paper_page_4'
  | 'paper_page_5'
  | 'paper_page_6';

export interface ModelAssetSpec {
  key: ModelKey;
  url: string;
  requiredNodes: string[];
  /** True only for high-DPI full paper sheets whose GPU texture residency should stay bounded */
  pagedPaperTexture?: boolean;
  note: string;
}

export const MODEL_ASSETS: Record<ModelKey, ModelAssetSpec> = {
  dish_pizza: {
    key: 'dish_pizza',
    url: publicAsset('/models/dish_pizza.glb'),
    requiredNodes: ['dish_pizza_root', 'plate_root', 'food_root'],
    note: 'Locally reconstructed captured pizza surface with a 2048px captured-color atlas and ceramic plate',
  },
  dish_pasta: {
    key: 'dish_pasta',
    url: publicAsset('/models/dish_pasta.glb'),
    requiredNodes: ['dish_pasta_root', 'plate_root', 'food_root'],
    note: 'Authored ingredient-textured PBR rigatoni GLB; see /models/PROVENANCE.json',
  },
  dish_sandwich: {
    key: 'dish_sandwich',
    url: publicAsset('/models/dish_sandwich.glb'),
    requiredNodes: ['dish_sandwich_root', 'plate_root', 'food_root'],
    note: 'CC0 sandwich mesh retextured with photographic ingredient materials and stoneware plate',
  },
  rtx_gpu: {
    key: 'rtx_gpu',
    url: publicAsset('/assets/models/rtx_gpu.glb'),
    requiredNodes: ['rtx_gpu_root', 'fan_left', 'fan_right'],
    note: 'Workstation dual-axial GPU prop with Z-axis rotating fans',
  },
  webar_smartphone: {
    key: 'webar_smartphone',
    url: publicAsset('/assets/models/webar_smartphone.glb'),
    requiredNodes: ['webar_smartphone_root', 'screen'],
    note: 'Titanium smartphone with +Z WebAR food UI OLED screen',
  },
  printed_menu: {
    key: 'printed_menu',
    url: publicAsset('/assets/models/printed_menu.glb'),
    requiredNodes: ['printed_menu_root'],
    note: 'Hardcover restaurant menu stand with UV-mapped menu typography',
  },
  camera_mini: {
    key: 'camera_mini',
    url: publicAsset('/assets/models/camera_mini.glb'),
    requiredNodes: ['camera_mini_root'],
    note: 'Poly Haven Camera_01 (cleaned, +Z optical lens axis)',
  },
  turntable_studio_rig: {
    key: 'turntable_studio_rig',
    url: publicAsset('/assets/models/turntable_studio_rig.glb'),
    requiredNodes: ['turntable_studio_rig_root', 'platter', 'tripod_camera', 'studio_floodlight'],
    note: 'Motorized turntable studio rig with Y-axis platter and key lamp',
  },
  boxing_ring: {
    key: 'boxing_ring',
    url: publicAsset('/assets/models/boxing_ring.glb'),
    requiredNodes: ['boxing_ring_root'],
    note: 'Championship comparison arena (deck surface y = 0.54)',
  },
  balance_scale: {
    key: 'balance_scale',
    url: publicAsset('/assets/models/balance_scale.glb'),
    requiredNodes: ['balance_scale_root', 'beam', 'left_pan', 'right_pan'],
    note: 'Brass balance scale with articulated fulcrum beam and level-keeping pans',
  },
  pointer_hand: {
    key: 'pointer_hand',
    url: publicAsset('/assets/models/pointer_hand.glb'),
    requiredNodes: ['pointer_hand_root', 'index_tip'],
    note: 'Articulated robot pointer hand (index_tip local ~[0.1223, 0.9935, -0.0308])',
  },
  research_paper_stack: {
    key: 'research_paper_stack',
    url: publicAsset('/assets/models/research_paper_stack.glb'),
    requiredNodes: ['research_paper_stack_root'],
    note: 'Five-sheet layered physical backing paper stack',
  },
  paper_page_1: {
    key: 'paper_page_1',
    url: publicAsset('/assets/models/paper_page_1.glb'),
    requiredNodes: ['paper_page_1'],
    pagedPaperTexture: true,
    note: 'IEEE paper Page 1 (220 DPI US Letter curled physical mesh)',
  },
  paper_page_2: {
    key: 'paper_page_2',
    url: publicAsset('/assets/models/paper_page_2.glb'),
    requiredNodes: ['paper_page_2'],
    pagedPaperTexture: true,
    note: 'IEEE paper Page 2 (220 DPI US Letter curled physical mesh)',
  },
  paper_page_3: {
    key: 'paper_page_3',
    url: publicAsset('/assets/models/paper_page_3.glb'),
    requiredNodes: ['paper_page_3'],
    pagedPaperTexture: true,
    note: 'IEEE paper Page 3 (220 DPI US Letter curled physical mesh)',
  },
  paper_page_4: {
    key: 'paper_page_4',
    url: publicAsset('/assets/models/paper_page_4.glb'),
    requiredNodes: ['paper_page_4'],
    pagedPaperTexture: true,
    note: 'IEEE paper Page 4 (220 DPI US Letter curled physical mesh)',
  },
  paper_page_5: {
    key: 'paper_page_5',
    url: publicAsset('/assets/models/paper_page_5.glb'),
    requiredNodes: ['paper_page_5'],
    pagedPaperTexture: true,
    note: 'IEEE paper Page 5 (220 DPI US Letter curled physical mesh)',
  },
  paper_page_6: {
    key: 'paper_page_6',
    url: publicAsset('/assets/models/paper_page_6.glb'),
    requiredNodes: ['paper_page_6'],
    pagedPaperTexture: true,
    note: 'IEEE paper Page 6 (220 DPI US Letter curled physical mesh)',
  },
};

export const SPLAT_ASSETS: Record<'pizza' | 'pasta' | 'sandwich', { url: string; totalCount: number; surfaceCount: number; haloCount: number }> = {
  pizza: { url: publicAsset('/assets/splats/dish_pizza.splatbin'), totalCount: 5880, surfaceCount: 5500, haloCount: 380 },
  pasta: { url: publicAsset('/assets/splats/dish_pasta.splatbin'), totalCount: 5880, surfaceCount: 5500, haloCount: 380 },
  sandwich: { url: publicAsset('/assets/splats/dish_sandwich.splatbin'), totalCount: 5880, surfaceCount: 5500, haloCount: 380 },
};

/** Maps each slide (1..18) to its required ModelKeys for prioritized/adjacent loading (keeps memory tight!). */
export function getModelsForSlide(slideId: number): ModelKey[] {
  switch (slideId) {
    case 1:
    case 18:
      return ['rtx_gpu', 'webar_smartphone', 'dish_pizza', 'dish_sandwich'];
    case 2:
      return ['printed_menu', 'turntable_studio_rig', 'dish_pizza', 'webar_smartphone'];
    case 3:
      return ['rtx_gpu', 'dish_pizza', 'webar_smartphone'];
    case 4:
      return ['dish_pizza'];
    case 5:
    case 6:
      return [];
    case 7:
      return ['camera_mini', 'turntable_studio_rig', 'rtx_gpu', 'webar_smartphone', 'dish_sandwich'];
    case 8:
      return ['turntable_studio_rig', 'dish_sandwich', 'camera_mini'];
    case 9:
      return ['rtx_gpu'];
    case 10:
      return ['dish_sandwich'];
    case 11:
      return ['dish_pasta'];
    case 12:
      return ['dish_pasta', 'dish_pizza', 'dish_sandwich'];
    case 13:
      return ['paper_page_5', 'research_paper_stack', 'pointer_hand', 'webar_smartphone', 'dish_pasta'];
    case 14:
      return ['dish_pasta', 'rtx_gpu'];
    case 15:
      return ['dish_pizza', 'dish_pasta', 'dish_sandwich'];
    case 16:
      return [];
    case 17:
      return ['paper_page_1'];
    default:
      return [];
  }
}

export function getPaperModelKey(page: number): ModelKey {
  const clamped = Math.max(1, Math.min(6, Math.round(page)));
  return `paper_page_${clamped}` as ModelKey;
}
