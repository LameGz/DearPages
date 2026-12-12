import type {Template, Theme, Mood} from '../types.ts'

// Color and type stay locked within each master. Page composition varies with count and orientation.
export const templates: Template[] = [
  {id:'scrap',name:'晴日拼贴',tag:'手作',summary:'方格纸、胶带和冲印白边，留住随手拍的小事。',paper:'#fcf8ec',ink:'#173e58',accent:'#dd573b',latin:'Sunny Days'},
  {id:'ticket',name:'沿途票根',tag:'车票',summary:'剪下这段路，车票记着出发日期、地点和时间。',paper:'#f6efdb',ink:'#194f49',accent:'#c9472e',latin:'Local Express'},
  {id:'dream',name:'白日梦剪贴',tag:'彩纸',summary:'碎纸边、彩色胶带和便签纸，把照片贴上收藏墙。',paper:'#faf7f1',ink:'#312540',accent:'#4c5bd6',latin:'Little Things'},
  {id:'comic',name:'分格漫游',tag:'漫画',summary:'粗墨边框、网点和对白框，照片就是今天的分镜。',paper:'#fff9e7',ink:'#222129',accent:'#de4731',latin:'On the Road'},
  {id:'weekly',name:'那天星期几',tag:'日历',summary:'圈出日历上的这一天，沿时间线回看照片。',paper:'#faf6eb',ink:'#203e58',accent:'#bd5140',latin:'Day by Day'},
  {id:'press',name:'旅行画报',tag:'杂志',summary:'大标题和错开的图栏，适合街景与建筑。',paper:'#fbfaf5',ink:'#221e19',accent:'#c53b26',latin:'Travel Issue'},
  {id:'film',name:'胶片放映室',tag:'暗房',summary:'深色底片和橙色帧号，给夜色与电影感。',paper:'#222323',ink:'#fff8e5',accent:'#ff9b52',latin:'After Hours'},
  {id:'post',name:'见字如面',tag:'书信',summary:'航空信封、邮票与横线，把片段寄给未来。',paper:'#f7f1dd',ink:'#264e67',accent:'#be473b',latin:'Post Card'},
  {id:'mood',name:'心情晴雨表',tag:'日记',summary:'手绘表情和圆角照片，记下今天的心情。',paper:'#fff8de',ink:'#41372a',accent:'#df6649',latin:'Good to Feel'},
  {id:'quiet',name:'留白写真',tag:'摄影',summary:'竖排题签与大块留白，适合安静的人像和风景。',paper:'#fdfcf9',ink:'#292e30',accent:'#aa4b38',latin:'Stillness'},
  {id:'field',name:'山野采集',tag:'自然',summary:'植物标本、编号和手写批注，收下路上的风物。',paper:'#f2efdf',ink:'#2c5038',accent:'#a7592e',latin:'Field Notes'},
  {id:'atlas',name:'蓝调索引',tag:'图录',summary:'钴蓝色块与紧凑网格，把细节编成一本图录。',paper:'#f6f5ec',ink:'#143cab',accent:'#1239ae',latin:'Photo Index'}
]
export const templateById=Object.fromEntries(templates.map(t=>[t.id,t])) as Record<Theme,Template>
export const moods: {id:Mood;label:string;color:string}[]=[
  {id:'sun',label:'开心',color:'#f9c941'},
  {id:'calm',label:'平静',color:'#a7dabe'},
  {id:'love',label:'喜欢',color:'#ffa69b'},
  {id:'wow',label:'惊喜',color:'#f7bc7a'},
  {id:'rain',label:'低落',color:'#aac9e8'},
  {id:'tired',label:'疲惫',color:'#d1bedd'}
]
