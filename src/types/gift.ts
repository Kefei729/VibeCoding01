export type NoteKey = 'bed' | 'star' | 'calendar';

export type ModalTarget = NoteKey | 'album' | null;

export type OrnamentId =
  | 'pinkStar'
  | 'redCreamBall'
  | 'greenBotanicalBall'
  | 'pinkFloralBall'
  | 'robinWreath';

export type ScenePhase =
  | 'intro'
  | 'cakeWish'
  | 'room'
  | 'celebrating'
  | 'transitionToAscii'
  | 'ascii'
  | 'transitionToRoom';

export type CustomRoomArtKey =
  | 'tree'
  | 'bed'
  | 'rug'
  | 'star'
  | 'lamp'
  | 'bunny'
  | 'calendar'
  | 'crystal'
  | 'guitar'
  | 'garland'
  | 'pinkStar'
  | 'redCreamBall'
  | 'greenBotanicalBall'
  | 'pinkFloralBall'
  | 'robinWreath';

export interface NoteConfig {
  key: NoteKey;
  label: string;
  heading: string;
  tapeColor: string;
  defaultMessage: string;
}

export interface HintProjection {
  id: string;
  label: string;
  x: number;
  y: number;
  visible: boolean;
  highlighted: boolean;
  kind: 'click' | 'drag';
}

export const MAX_ALBUM_PHOTOS = 15;

const PHOTO_BASE = `${import.meta.env.BASE_URL}assets/aistudio`;

export const DEFAULT_ALBUM_PHOTOS: (string | null)[] = [
  `${PHOTO_BASE}/img_v3_0217s_4ab4b8d0-94a7-4c43-b1d1-f26f78a181dg_749aade0.jpg`,
  `${PHOTO_BASE}/photo2_cropped.jpg`,
  `${PHOTO_BASE}/img_v3_0217s_aaf382c9-445a-4b81-906d-c60c4c6b82cg_5484398e.jpg`,
  `${PHOTO_BASE}/img_v3_0217s_bdb65e5d-8296-460e-8fd1-5ac8b66fa4fg_a289a544.jpg`,
  `${PHOTO_BASE}/img_v3_0217s_9f5945ee-8d13-4cd6-80f0-9274bc9aff5g_abc4432c.jpg`,
  `${PHOTO_BASE}/img_v3_0217s_09b51587-daaf-49f8-9fee-7d36897f298g_b31130ac.jpg`,
  `${PHOTO_BASE}/img_v3_0217s_037ed7e7-9e39-4ee8-a4b8-5b01c77d8a1g_4a1466a5.jpg`,
  `${PHOTO_BASE}/img_v3_0217s_aa121d62-c34c-432b-b59a-89d0bbf4275g_33e2ebc8.jpg`,
  `${PHOTO_BASE}/img_v3_0217s_9886c0eb-bd5e-474a-99f3-036cfa3022eg_8ffd1306.jpg`,
  `${PHOTO_BASE}/img_v3_0217s_c17fb33f-2777-4b6b-a516-35e42cbd582g_4c51640b.jpg`,
  `${PHOTO_BASE}/img_v3_0217s_f1d396f8-35c3-4d6b-ab44-b4897c2d686g_a9ba85fb.jpg`,
  `${PHOTO_BASE}/img_v3_0217s_add5a7da-6c8c-4dec-a598-d7a79d610b5g_efd3d5d9.jpg`,
  `${PHOTO_BASE}/img_v3_0217s_9b771f82-1908-41d3-bcde-69dedaddaa9g_7081efb2.jpg`,
  `${PHOTO_BASE}/img_v3_0217s_63e7b88d-8e1b-4a46-b59a-60bdd558e0dg_961797b7.jpg`,
  `${PHOTO_BASE}/img_v3_0217s_8f7fe32b-3c35-4d1e-9584-d0ee85faaebg_b96965cb.jpg`,
];

export interface GiftCustomAssets {
  ambientAudioUrl: string | null;
  ambientFileName: string | null;
  christmasAudioUrl: string | null;
  christmasFileName: string | null;
  photoUrls: (string | null)[];
  notes: Record<NoteKey, string>;
  customArt: Partial<Record<CustomRoomArtKey, string>>;
}

export const CUSTOM_ART_LABELS: Record<CustomRoomArtKey, string> = {
  tree: '圣诞树',
  bed: '温暖小床',
  rug: '圆地毯',
  star: '小星星',
  lamp: '小台灯',
  bunny: '玩偶兔子',
  calendar: '生日日历',
  crystal: '水晶摆件',
  guitar: '床边吉他',
  garland: '星星挂灯',
  pinkStar: '粉星挂件',
  redCreamBall: '红纹挂球',
  greenBotanicalBall: '绿叶挂球',
  pinkFloralBall: '粉花挂球',
  robinWreath: '知更鸟花环',
};

export const NOTE_CONFIGS: Record<NoteKey, NoteConfig> = {
  bed: {
    key: 'bed',
    label: '温暖的小床',
    heading: 'To Dear WenXin · 安心好梦',
    tapeColor: 'rgba(139, 174, 146, 0.72)',
    defaultMessage:
      '虽然我们常常也控制不住自己熬夜，总是压力很大，但希望21岁的温馨可以多睡个好觉，养好身体，远离所有的感冒和疾病。还有毕业论文也可以顺利，这样安心好梦~',
  },
  star: {
    key: 'star',
    label: '闪亮的小星星',
    heading: 'To Dear WenXin · 灿烂21岁',
    tapeColor: 'rgba(232, 200, 114, 0.78)',
    defaultMessage:
      '你知道我找我俩的照片找的多辛苦，才发现我们最近一次合照居然只是24年在酒店了，我们也就有两年都没见了，向你表达思念！（所以我们的合照都去哪儿了...) 尽管如此，能感觉到你的20岁也经历了很多，彷徨和忙碌，为什么长大就是很难呢，一点儿也不简单...只是不管你做什么决定我都完全地支持你，也很高兴你做出了很多决定，你当空中飞人那几天我是一边心疼你也一边敬佩你，温馨就是一直很优秀啊，所以21岁也会更加灿烂。',
  },
  calendar: {
    key: 'calendar',
    label: '生日日历',
    heading: 'To Dear WenXin · 16.Dec',
    tapeColor: 'rgba(214, 142, 152, 0.78)',
    defaultMessage:
      '其实我不敢设想下次我们见面是什么时候，但总觉得我们也没怎么分开，网线可以穿过时差（当然每次你熬大夜时差就消失了），大概长大的代价就是能见面的机会是得掰着指头数的。我们反正不会上后会有期的我倒是一点不担心。只希望你一定记着坏人的话不要听，你的分享欲也一直有听众，你的理想和信念也值得被珍重',
  },
};
