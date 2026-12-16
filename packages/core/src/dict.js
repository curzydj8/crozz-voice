const entries = [
  ["hello", "你好"], ["goodbye", "再见"], ["please", "请"], ["thanks", "谢谢"], ["thank you", "谢谢"],
  ["yes", "是"], ["no", "不"], ["sorry", "对不起"], ["welcome", "欢迎"], ["good", "好"],
  ["bad", "坏"], ["great", "很棒"], ["love", "爱"], ["like", "喜欢"], ["want", "想要"],
  ["need", "需要"], ["help", "帮助"], ["work", "工作"], ["time", "时间"], ["day", "天"],
  ["today", "今天"], ["tomorrow", "明天"], ["yesterday", "昨天"], ["week", "星期"], ["month", "月"],
  ["year", "年"], ["morning", "早上"], ["afternoon", "下午"], ["evening", "晚上"], ["night", "夜晚"],
  ["people", "人们"], ["person", "人"], ["friend", "朋友"], ["family", "家庭"], ["child", "孩子"],
  ["man", "男人"], ["woman", "女人"], ["name", "名字"], ["home", "家"], ["house", "房子"],
  ["room", "房间"], ["school", "学校"], ["company", "公司"], ["meeting", "会议"], ["team", "团队"],
  ["world", "世界"], ["country", "国家"], ["city", "城市"], ["place", "地方"], ["way", "方式"],
  ["thing", "事情"], ["idea", "想法"], ["question", "问题"], ["answer", "答案"], ["problem", "问题"],
  ["story", "故事"], ["word", "单词"], ["language", "语言"], ["English", "英语"], ["Chinese", "中文"],
  ["water", "水"], ["food", "食物"], ["coffee", "咖啡"], ["tea", "茶"], ["book", "书"],
  ["phone", "电话"], ["computer", "电脑"], ["car", "汽车"], ["money", "钱"], ["price", "价格"],
  ["message", "消息"], ["email", "电子邮件"], ["video", "视频"], ["audio", "音频"], ["voice", "语音"],
  ["text", "文本"], ["music", "音乐"], ["movie", "电影"], ["news", "新闻"], ["weather", "天气"],
  ["sun", "太阳"], ["rain", "雨"], ["hot", "热"], ["cold", "冷"], ["happy", "开心"],
  ["sad", "难过"], ["easy", "容易"], ["difficult", "困难"], ["important", "重要"], ["different", "不同"],
  ["same", "相同"], ["new", "新的"], ["old", "旧的"], ["big", "大的"], ["small", "小的"],
  ["fast", "快"], ["slow", "慢"], ["beautiful", "漂亮"], ["beautifully", "漂亮地"], ["interesting", "有趣"],
  ["understand", "理解"], ["know", "知道"], ["think", "认为"], ["say", "说"], ["speak", "说话"],
  ["talk", "交谈"], ["tell", "告诉"], ["ask", "询问"], ["go", "去"], ["come", "来"],
  ["get", "得到"], ["give", "给"], ["make", "制作"], ["do", "做"], ["have", "有"],
  ["see", "看见"], ["look", "看"], ["watch", "观看"], ["hear", "听见"], ["listen", "听"],
  ["read", "阅读"], ["write", "写"], ["learn", "学习"], ["teach", "教"], ["study", "学习"],
  ["eat", "吃"], ["drink", "喝"], ["buy", "购买"], ["pay", "付款"], ["use", "使用"],
  ["open", "打开"], ["close", "关闭"], ["start", "开始"], ["stop", "停止"], ["finish", "完成"],
  ["wait", "等待"], ["call", "打电话"], ["meet", "见面"], ["live", "生活"], ["move", "移动"],
  ["travel", "旅行"], ["send", "发送"], ["show", "展示"], ["find", "找到"], ["keep", "保持"],
  ["remember", "记得"], ["forget", "忘记"], ["try", "尝试"], ["change", "改变"], ["create", "创建"],
  ["plan", "计划"], ["agree", "同意"], ["decide", "决定"], ["feel", "感觉"], ["hope", "希望"],
  ["can", "可以"], ["will", "将会"], ["must", "必须"], ["should", "应该"], ["because", "因为"],
  ["and", "和"], ["but", "但是"], ["or", "或者"], ["with", "和"], ["without", "没有"],
  ["before", "之前"], ["after", "之后"], ["about", "关于"], ["good morning", "早上好"], ["good night", "晚安"],
];

const dictionary = new Map();
for (const [english, chinese] of entries) {
  dictionary.set(english.toLowerCase(), chinese);
  if (!dictionary.has(chinese)) dictionary.set(chinese, english);
}

function normalizeEnglish(word) {
  const value = word.trim().toLowerCase();
  if (dictionary.has(value)) return value;

  const candidates = [];
  if (value.endsWith("ies") && value.length > 4) candidates.push(`${value.slice(0, -3)}y`);
  if (value.endsWith("ves") && value.length > 4) {
    candidates.push(`${value.slice(0, -3)}f`, `${value.slice(0, -3)}fe`);
  }
  if (value.endsWith("ing") && value.length > 5) {
    const stem = value.slice(0, -3);
    candidates.push(stem, `${stem}e`);
    if (/(.)\1$/.test(stem)) candidates.push(stem.slice(0, -1));
  }
  if (value.endsWith("ied") && value.length > 4) candidates.push(`${value.slice(0, -3)}y`);
  if (value.endsWith("ed") && value.length > 4) {
    const stem = value.slice(0, -2);
    candidates.push(stem, `${stem}e`);
    if (/(.)\1$/.test(stem)) candidates.push(stem.slice(0, -1));
  }
  if (value.endsWith("es") && value.length > 4) candidates.push(value.slice(0, -2), value.slice(0, -1));
  if (value.endsWith("s") && value.length > 3) candidates.push(value.slice(0, -1));

  return candidates.find((candidate) => dictionary.has(candidate)) ?? value;
}

/** 查询内置中英词典；找不到时返回 null。 */
export function lookupWord(word) {
  if (typeof word !== "string" || !word.trim()) return null;
  const value = word.trim();
  const english = normalizeEnglish(value);
  return dictionary.get(english) ?? dictionary.get(value) ?? null;
}

export const dictionarySize = dictionary.size;
