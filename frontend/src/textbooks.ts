import type { Word } from "./model.ts";
export const textbook = "人教版（2019）· 主题选词";
const themes =
  `新生入学|campus student teacher class grade experiment anxious nervous confident impression personality strategy
青春生活|teenager challenge volunteer prefer responsible youth club literature debate schedule activity habit
旅行计划|travel passport hotel flight destination journey ticket transport tourist guide airport map
体育与健康|sport athlete competition exercise health champion team training injury strength coach match
自然灾害|earthquake flood storm disaster rescue damage shelter survive emergency fire drought safety
世界语言|language native English accent speech vocabulary grammar writing culture history communication character
文化遗产|heritage temple preserve history ancient valuable tradition museum protect project cultural building
野生动物保护|wildlife animal species danger habitat hunt protect forest nature environment elephant extinction
互联网|internet online website computer information technology blog network privacy digital screen search
历史与传统|history tradition country kingdom castle capital symbol custom ancient culture battle national
音乐世界|music song piano concert performance audience composer sing classical band stage instrument
节日庆典|festival celebrate holiday tradition family gift decoration gather custom lantern dinner moon
道德与美德|honest kindness respect trust responsibility choice courage generous patient help duty care
多元文化|culture language custom minority local traditional history diversity region population community society
太空探索|space planet astronaut earth moon satellite scientist universe rocket launch explore gravity
金钱的价值|money value wealth bank cost price pay spend save income business rich
杰出人物|achievement scientist research success discover effort career award contribution admire project leader
未来生活|future technology smart robot energy automatic possible change science innovation machine modern
自然公园|park nature forest landscape mountain river lake animal visitor beautiful attraction plant
肢体语言|body gesture smile face eye movement hand shake express emotion communication signal
农业与土地|farm farmer field crop land soil rice plant grow food harvest agriculture
科学与科学家|science research experiment theory evidence scientist discover question method study test result
跨文化交流|abroad exchange culture language international student experience adapt communication study foreign university
饮食文化|food dish meal taste dinner restaurant favourite spicy traditional fresh cook diet
辽阔之旅|journey train mountain lake distance trip scenery forest coast village travel winter
急救知识|aid emergency medical doctor hospital injury accident treatment health patient pain nurse
艺术欣赏|art artist painting picture colour gallery museum exhibition style famous modern creative
健康生活|healthy habit diet exercise sleep energy lifestyle balance daily rest stress relax
环境保护|environment pollution climate weather waste recycle clean air water forest energy green
逆境与勇气|courage challenge difficulty adventure danger hope journey survive strength team confidence effort
诗歌赏析|poem poetry poet emotion rhythm language image line word write read meaning
科幻世界|science fiction robot future machine intelligence technology imagine dream space human novel
地标与景点|landmark building city tourist attraction bridge beach history island travel famous culture
海洋探索|ocean sea water ship fish coast island explore wave deep beach discovery
分享与助人|share volunteer help community support project school work team kindness care service
职业规划|career job skill interview application company work experience ability education college plan`.split(
    "\n",
  );
export function thematicWords(words: Word[]) {
  const lookup = new Map(words.map((w) => [w.word.toLowerCase(), w]));
  return themes.flatMap((line, i) => {
    const [topic, items] = line.split("|"),
      b = Math.ceil(i / 5);
    const volume =
      (b <= 3 ? "必修" : "选择性必修") + "一二三四"[(b <= 3 ? b : b - 3) - 1];
    const unit =
      (i ? "Unit " + (((i - 1) % 5) + 1) : "Welcome Unit") + " · " + topic;
    return items
      .split(" ")
      .filter((k) => lookup.has(k))
      .map((k) => {
        const w = lookup.get(k);
        return {
          ...w,
          id: "pep19-" + i + "-" + w.id,
          book: textbook,
          grade: "高中",
          volume: b ? volume : "必修一",
          unit,
          theme: "",
          source: "按人教版单元主题选编，非教材原词表 · " + w.source,
        };
      });
  });
}
