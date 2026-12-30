"use strict";
const $ = (id) => document.getElementById(id),
  all = (s) => [...document.querySelectorAll(s)];
const esc = (s) =>
  String(s ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
const svg = (d) =>
  `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
const icons = [
  "M3 6h6v6H3zM15 4h6v6h-6zM15 15h6v6h-6zM9 9h3v9h3M12 9V7h3",
  "M4 6l2 2 4-4M13 6h8M4 13l2 2 4-4M13 13h8M13 20h8",
  "M12 2a10 10 0 1 0 .01 0M7 12l3 3 7-7",
  "M4 20V12h3v8zM11 20V4h3v16zM18 20v-6h3v6z",
  "M5 3h10l4 4v14H5zM14 3v6h5M9 12h6M9 16h4",
  "M7 4H3v16h4M17 4h4v16h-4M7 12h10M9 9v6M15 9v6",
  "M12 2l8 3v6q0 7-8 11-8-4-8-11V5zM8 12l3 3 5-6",
  "M9 14l6-6M6 12l-2 2a4 4 0 0 0 6 6l3-3M18 12l2-2a4 4 0 0 0-6-6l-3 3",
  "M3 8V3h5M16 3h5v5M21 16v5h-5M8 21H3v-5M8 8h8v8H8z",
  "M8 5H5a2 2 0 1 0 0 4h13a5 5 0 0 1 0 10h-4M8 19a3 3 0 1 0-6 0 3 3 0 0 0 6 0M19 5a2 2 0 1 0-4 0 2 2 0 0 0 4 0",
  "M3 7l9-4 9 4-9 4zM3 12l9 4 9-4M3 17l9 4 9-4",
];
const kinds = {
  choice: ["单选分类", "从候选项中选出最符合的一项，并比较各项概率。"],
  set: [
    "多标签分类",
    "分别判断每个标签是否适用，可以同时选中多项。",
    "耳机没声音，我想退货。另外快递迟到了三天。",
    "涉及哪些问题？",
    { 质量问题: "商品故障", 配送延迟: "未按时送达", 退款: "要求退货退款" },
  ],
  noul: [
    "是否判断",
    "返回答案为「是」的概率，按你设定的分界线判定。",
    "我的订单收到时已经损坏，我想退款。",
    "客户是否感到不满？",
  ],
  score: [
    "等级评分",
    "按从低到高的等级评分，最低为 0，分值可以是小数。",
    "每次点击保存，应用就会闪退，重新打开后文件也消失了。",
    "这个问题有多严重？",
    ["仅影响外观", "影响操作", "导致数据丢失"],
  ],
  extract: [
    "字段提取",
    "从原文提取文字、数字或日期，并查看出处。",
    "2027 年 3 月 14 日晚，列车从维也纳出发。双人包厢每个床位售价 129 欧元。",
    "每个床位的价格是多少？",
  ],
  span: [
    "片段标注",
    "找出所有符合标签的原文片段，返回位置和概率。",
    "请把三月的账单发给林晓，邮箱是 xiao@example.com。",
    "",
    { 姓名: "人名", 邮箱: "电子邮件地址" },
  ],
  verify: [
    "事实核验",
    "对照可信材料，找出回答中缺少依据的内容。",
    "客房可以看到海港。早餐供应时间为 7 点至 10 点。禁止携带宠物。",
    "客房可以看到海港，您可以带狗入住。",
  ],
  relation: [
    "关系识别",
    "识别两个实体之间的有向关系，实体名称应与原文一致。",
    "居里夫人出生于华沙，曾两次获得诺贝尔奖。",
  ],
  box: [
    "目标定位",
    "在图片或指定视频帧上框出目标。置信度低时，目标可能不存在。",
    "动物园里的两头大象。",
    "小象",
  ],
  track: [
    "视频追踪",
    "逐帧查看目标位置、定位置信度和可见概率。",
    "草地上的马鹿。",
    "马鹿",
  ],
  batch: [
    "组合与批量",
    "把不同题型加到同一个请求，也可以让多条文本共用这组题。",
    "今天收到的商品坏了，明天急用，能换吗？",
  ],
};
const model = "vllm-sr/mobius-1-flash",
  pretty = (x) => JSON.stringify(x, null, 2),
  pct = (n) => (n * 100).toFixed(2) + "%";
const scenes = {
  choice: [
    { title: "客服 · 工单分流" },
    {
      title: "招聘 · 岗位归类",
      fields: {
        state: "负责建设数据仓库，维护 ETL 调度任务，优化离线 SQL。",
        instructions: "这段职责最符合哪个岗位方向？",
      },
      rows: [
        ["数据工程", "数据管道、仓库和调度"],
        ["前端研发", "网页界面和交互"],
        ["产品运营", "活动策划和用户增长"],
      ],
    },
    {
      title: "技术 · 自定义依赖关系",
      fields: {
        state:
          "结算服务调用订单服务。订单服务调用库存服务。结算服务不直接调用库存服务。",
        instructions: "仅依据材料，结算服务对库存服务是什么关系？",
      },
      rows: [
        ["直接依赖", "结算直接调用库存"],
        ["间接依赖", "通过至少一个中间服务调用库存"],
        ["没有依赖", "材料明确排除相关依赖"],
        ["证据不足", "材料不能判定"],
      ],
    },
  ],
  set: [
    { title: "电商 · 售后标签" },
    {
      title: "旅行 · 目的地偏好",
      fields: {
        state:
          "希望高铁三小时内到，带小朋友看动物，最好有室内展馆，不打算爬山。",
        instructions: "这位旅客明确提出了哪些偏好？",
      },
      rows: [["亲子活动"], ["高铁可达"], ["室内活动"], ["登山徒步"]],
    },
    {
      title: "研发 · 故障影响",
      fields: {
        state: "移动端保存按钮一直转圈；刷新后草稿消失。网页版未复现。",
        instructions: "问题有哪些已知影响？",
      },
      rows: [["移动端异常"], ["网页端异常"], ["操作受阻"], ["草稿丢失"]],
    },
  ],
  noul: [
    { title: "客服 · 不满信号" },
    {
      title: "会议 · 时间变更",
      fields: {
        state: "周四下午我临时出差，原定的回顾会取消。周五上午十点大家可以吗？",
        instructions: "发言人是否提议了新的会议时间？",
      },
    },
    {
      title: "合同 · 通知时限",
      fields: {
        state:
          "规则：解约须提前至少 30 天书面通知。甲方在解约前 20 天发出书面通知。",
        instructions: "甲方的通知是否符合这项规则？",
        yes: "至少提前 30 天且为书面通知",
        no: "少于 30 天，或未书面通知",
      },
    },
  ],
  score: [
    { title: "研发 · 缺陷严重度" },
    {
      title: "餐饮 · 情绪评分",
      fields: {
        state: "等位有点久，不过菜很好吃，服务员也很热情，下次还会来。",
        instructions: "评价整体有多正面？",
      },
      rows: [
        ["", "很负面"],
        ["", "偏负面"],
        ["", "中性"],
        ["", "偏正面"],
        ["", "很正面"],
      ],
    },
    {
      title: "运营 · 工单紧急度",
      fields: {
        state: "本周开始，所有门店的收银终端都无法完成付款，暂无替代方式。",
        instructions: "根据覆盖范围和是否有替代方案，给这条工单评紧急度。",
      },
      rows: [
        ["", "不阻塞业务"],
        ["", "局部受影响，有替代方式"],
        ["", "局部阻塞，无替代方式"],
        ["", "全范围业务阻塞"],
      ],
    },
  ],
  extract: [
    { title: "旅行 · 车票价格" },
    {
      title: "合同 · 生效日期",
      fields: {
        state:
          "协议签署于 2027 年 1 月 12 日。双方同意协议自 2027 年 2 月 1 日起生效，有效期一年。",
        instructions: "协议生效日期是什么？",
        value: "date",
      },
    },
    {
      title: "PDF · 寻猫悬赏",
      fields: {
        state: "寻猫启事",
        instructions: "悬赏金额是多少欧元？",
        value: "number",
      },
      media: "lost-cat.pdf",
    },
  ],
  span: [
    { title: "办公 · 个人信息标注" },
    {
      title: "物流 · 地址与单号",
      fields: {
        state:
          "寄往成都市锦江区春熙路 18 号，运单号 SF1234567890，预计下周一送达。",
      },
      rows: [
        ["收货地址", "完整邮寄地址"],
        ["运单号", "用于查询物流的号码"],
      ],
    },
    {
      title: "运维 · 日志关键信息",
      fields: {
        state:
          "10:42，checkout-api 请求失败，错误码 HTTP 503；重试库存服务 inventory-api 后恢复。",
      },
      rows: [
        ["服务名", "带连字符的服务标识"],
        ["错误码", "日志中的 HTTP 状态码"],
      ],
    },
  ],
  verify: [
    { title: "酒店 · 宠物政策核验" },
    {
      title: "售后 · 退款承诺核验",
      fields: {
        state: "未拆封商品可在签收 7 天内申请退款；退货运费由买家承担。",
        answer: "未拆封商品可在 7 天内申请退款，退货运费也由商家承担。",
      },
    },
    {
      title: "会议 · 纪要核验",
      fields: {
        state:
          "周五下午 2 点进行内部演练，地点为三楼会议室；跨部门评审时间尚未确定。",
        answer: "内部演练是周五下午 2 点，跨部门评审也安排在同一天。",
      },
    },
  ],
  relation: [
    { title: "人物 · 出生地" },
    {
      title: "地理 · 国家与下辖地区",
      fields: {
        state: "加利福尼亚州是美国的一个州，位于美国西海岸。",
        head: "美国",
        tail: "加利福尼亚州",
      },
    },
    {
      title: "文学 · 作品与作者",
      fields: {
        state: "《三体》是中国科幻作家刘慈欣创作的科幻小说。",
        head: "《三体》",
        tail: "刘慈欣",
      },
    },
  ],
  box: [
    { title: "动物园 · 定位小象", media: "elephants.jpg" },
    {
      title: "仓储 · 托盘区目标",
      fields: { state: "仓库托盘区。", instructions: "红色工具箱" },
      media: "mobius_localize_warehouse.png",
    },
    {
      title: "交通 · 停车场入口",
      fields: { state: "停车场入口。", instructions: "红色八边形 STOP 停车标志" },
      media: "mobius_localize_road.png",
    },
  ],
  track: [
    { title: "野外 · 追踪马鹿", media: "elk.mp4" },
    {
      title: "交通 · 追踪黄色厢式车",
      fields: { state: "车辆从园区路面驶过。", instructions: "黄色厢式车" },
      media: "mobius_track_vehicle.mp4",
    },
    {
      title: "体育 · 追踪弹跳篮球",
      fields: { state: "篮球在室外球场弹跳。", instructions: "橙色篮球" },
      media: "mobius_track_ball.mp4",
    },
  ],
  batch: [
    {
      title: "售后 · 诉求分类与急件判断",
      questions: [
        ["noul", { id: "urgent", instructions: "需要今天处理吗？" }],
        [
          "choice",
          { id: "topic", instructions: "主要诉求是什么？" },
          [["换货"], ["咨询"], ["其他"]],
        ],
      ],
    },
    {
      title: "运维 · 批量评估故障",
      fields: {
        inputMode: "batch",
        state:
          "支付服务所有请求失败，所有用户无法结账。\n后台报表小数点显示错误，原始数据正常。\n新版安卓客户端启动后闪退，旧版可以使用。",
      },
      questions: [
        ["noul", { id: "blocking", instructions: "是否阻塞核心操作？" }],
        [
          "score",
          { id: "severity", instructions: "故障有多严重？" },
          [
            ["", "仅外观"],
            ["", "部分操作失败"],
            ["", "核心业务不可用"],
          ],
        ],
      ],
    },
    {
      title: "文档 · PDF 定位金额与核验主题",
      fields: { state: "寻猫启事。" },
      media: "lost-cat.pdf",
      questions: [
        [
          "extract",
          {
            id: "reward",
            instructions: "悬赏金额是多少欧元？",
            value: "number",
          },
        ],
        [
          "noul",
          { id: "missing_cat", instructions: "海报是在寻找一只走失的猫吗？" },
        ],
      ],
    },
  ],
};
const relKeys =
  "applies_to_jurisdiction author award_received basin_country capital capital_of cast_member chairperson characters child composer conflict contains_administrative_territorial_entity continent country country_of_citizenship country_of_origin creator date_of_birth date_of_death developer director dissolved,_abolished_or_demolished educated_at employer end_time ethnic_group father followed_by follows founded_by genre has_part head_of_government head_of_state headquarters_location inception influenced_by instance_of languages_spoken,_written_or_signed league legislative_body located_in_or_next_to_body_of_water located_in_the_administrative_territorial_entity located_on_terrain_feature location location_of_formation lyrics_by manufacturer member_of member_of_political_party member_of_sports_team military_branch mother mouth_of_the_watercourse narrative_location none notable_work official_language operator original_language_of_work original_network owned_by parent_organization parent_taxon part_of participant participant_of performer place_of_birth place_of_death platform point_in_time position_held present_in_work producer product_or_material_produced publication_date publisher record_label relation replaced_by replaces residence screenwriter separated_from series sibling sister_city spouse start_time subclass_of subsidiary territory_claimed_by unemployment_rate work_location".split(
    " ",
  );
const names =
  "适用辖区 作者 所获奖项 流域国家 首都或首府 是其首都 演员 主席 角色 子女 作曲 相关冲突 下辖行政区 所在洲 国家 国籍 原产国 创作者 出生日期 去世日期 开发者 导演 解散或拆除日期 就读学校 雇主 结束时间 族群 父亲 后继 前身 创办人 类型 包含 政府首脑 国家元首 总部所在地 成立时间 受其影响 属于类别 使用语言 联赛 立法机构 临近水域 所在行政区 所在地形 地点 组建地点 作词 制造商 所属组织 所属政党 所属运动队 军种 母亲 河流入海口 故事发生地 无明确关系 代表作 官方语言 运营者 作品原语言 首播电视网 所有者 上级组织 上级分类单元 是其一部分 参与者 参与事件 表演者 出生地 去世地 平台 时间点 所任职务 出现于 制片人 生产的产品或材料 发布日期 出版商 唱片公司 亲属 被其取代 取代 居住地 编剧 分离自 系列 兄弟姐妹 友好城市 配偶 开始时间 子类 子公司 领土声索方 失业率 工作地点".split(
    " ",
  );
const relations = new Map(relKeys.map((k, i) => [k, names[i]]));
let type = "choice",
  tab = "view",
  example,
  files = [],
  result = null,
  key = "",
  hasKey = false,
  busy = false,
  revision = 0,
  logs = [],
  timer;
function toast(text) {
  $("toast").textContent = text;
  $("toast").hidden = false;
  clearTimeout(timer);
  timer = setTimeout(() => ($("toast").hidden = true), 3200);
}
function button(id, d) {
  $(id).insertAdjacentHTML("afterbegin", svg(d));
}
button("historyBtn", "M3 5v5h5M3 10a9 9 0 1 1 2 8M12 7v6l3 2");
button("theme", "M20 15A9 9 0 0 1 9 4a9 9 0 1 0 11 11Z");
button("copy", "M8 8h12v13H8zM4 16V3h12");
button("reset", "M4 4v6h6M4 10a8 8 0 1 1 1 7");
button("config", "M3 7h5m4 0h9M3 17h10m4 0h4M8 5h4v4H8zM13 15h4v4h-4z");
button("run", "M6 4l13 8-13 8z");
$("theme").onclick = () =>
  (document.documentElement.dataset.theme =
    getComputedStyle(document.documentElement).colorScheme === "dark"
      ? "light"
      : "dark");
function keyStatus() {
  $("keyBtn").textContent = key || hasKey ? "密钥已配置" : "设置密钥";
  $("keyBtn").classList.toggle("on", !!(key || hasKey));
  $("keyInfo").textContent = key
    ? "正在使用本页密钥，留空可清除。"
    : hasKey
      ? "正在使用本机进程中的密钥。"
      : "运行前请填入官方接口密钥。";
}
$("keyBtn").onclick = () => $("keys").showModal();
$("save").onclick = () => {
  const v = $("secret").value.trim();
  if (v && !/^sk-vsr-[\w-]+$/.test(v)) {
    $("keyInfo").textContent = "密钥格式不正确，请检查。";
    return;
  }
  key = v;
  keyStatus();
  $("keys").close();
};
$("keys").onclose = () => ($("secret").value = "");
all("[data-close]").forEach(
  (b) => (b.onclick = () => b.closest("dialog").close()),
);
$("nav").innerHTML = Object.entries(kinds)
  .map(
    ([k, [title]], i) =>
      (({ 0: "判断与评分", 4: "文本理解", 8: "视觉理解", 10: "批量实验" })[i]
        ? `<h3>${{ 0: "判断与评分", 4: "文本理解", 8: "视觉理解", 10: "批量实验" }[i]}</h3>`
        : "") + `<button data-type="${k}">${svg(icons[i])}${title}</button>`,
  )
  .join("");
const field = (id, label, value = "", attrs = "") =>
  `<div><label for="${id}">${label}</label><input id="${id}" value="${esc(value)}" ${attrs}></div>`;
const area = (id, label, s, rows = 3) =>
  `<div><label for="${id}">${label}</label><textarea id="${id}" rows="${rows}">${esc(s)}</textarea></div>`;
const select = (id, label, values) =>
  `<div><label for="${id}">${label}</label><select id="${id}">${Object.entries(
    values,
  )
    .map(([k, v]) => `<option value="${k}">${v}</option>`)
    .join("")}</select></div>`;
const btn = (id, text) =>
  `<button type="button" class="link" id="${id}">${text}</button>`;
function option(list, kind, k = "", v = "") {
  const row = document.createElement("div");
  row.className = "option" + (kind === "score" ? " score" : "");
  row.innerHTML =
    (kind === "score"
      ? "<span></span>"
      : `<input aria-label="标签名" placeholder="标签名" value="${esc(k)}">`) +
    `<input aria-label="${kind === "score" ? "等级" : "说明"}" placeholder="${kind === "score" ? "等级含义" : "说明（选填）"}" value="${esc(v)}"><button type="button" aria-label="删除此项">×</button>`;
  list.append(row);
  const renumber = () =>
    list.querySelectorAll(".score span").forEach((s, i) => (s.textContent = i));
  row.querySelector("button").onclick = () => {
    row.remove();
    renumber();
    dirty();
  };
  renumber();
}
function wireOptions(
  kind,
  prefix = "",
  rows = Object.entries(kinds[kind][4] || {}),
) {
  const list = $(prefix + "options");
  if (!list) return;
  rows.forEach(([k, v]) => option(list, kind, k, v));
  $(prefix + "add").onclick = () => {
    option(list, kind);
    list.lastElementChild.querySelector("input").focus();
    dirty();
  };
}
function questionFields(k, p = "") {
  const [, , , instruction, opts] = kinds[k];
  let html = "";
  if (instruction && k !== "verify")
    html += field(
      p + "instructions",
      ["box", "track"].includes(k) ? "要找的目标" : "问题指令",
      instruction,
    );
  if (opts)
    html += `<div><div class="between"><b>${k === "score" ? "评分等级 · 从低到高" : k === "span" ? "标注标签" : "候选项"}</b>${btn(p + "add", "＋ 添加一项")}</div><div id="${p}options"></div></div>`;
  if (k === "verify" && !p) html += area("answer", "待核验的回答", instruction);
  if (k === "relation")
    html +=
      field(p + "head", "起点实体", "居里夫人") +
      field(p + "tail", "终点实体", "华沙");
  if (k === "extract")
    html +=
      select(p + "value", "提取格式", {
        number: "数字",
        text: "文本",
        date: "日期",
      }) +
      field(
        p + "locale",
        "地区格式（选填）",
        "",
        'placeholder="如 en-US、en-GB"',
      );
  if (k === "noul")
    html +=
      field(p + "yes", "判为「是」的条件（选填）") +
      field(p + "no", "判为「否」的条件（选填）");
  if (["span", "set", "noul", "verify"].includes(k))
    html += field(
      p + "threshold",
      k === "noul" ? "本地判定阈值" : "匹配阈值",
      "0.5",
      'type="number" min="0" max="1" step="0.01"',
    );
  if (k === "box")
    html += field(
      p + "at",
      "视频时间点（秒，仅用于视频）",
      "0",
      'type="number" min="0" step="any"',
    );
  if (k === "track")
    html += select(p + "rate", "每秒采样次数", { 1: "1 次", 2: "2 次" });
  return html;
}
function load(k, scene = "0") {
  if (busy) return;
  type = k;
  revision++;
  files = [];
  result = k === "choice" && scene === "0" ? example : null;
  tab = "view";
  all("[data-type]").forEach((b) => {
    b.classList.toggle("active", b.dataset.type === k);
    b.setAttribute("aria-pressed", b.dataset.type === k);
  });
  const [title, desc, s] = kinds[k];
  $("name").innerHTML =
    `${title}<code>${k === "batch" ? "questions" : k}</code>`;
  $("intro").textContent = desc;
  $("scene").replaceChildren(
    ...scenes[k].map(({ title }, i) => new Option(title, i)),
  );
  $("scene").value = scene;
  let html =
    k === "batch"
      ? select("inputMode", "运行范围", {
          single: "一份材料，多道题",
          batch: "多行文本，每行跑同一组题",
        })
      : "";
  html += area(
    "state",
    k === "verify" ? "可信原文" : "输入内容",
    s,
    k === "batch" ? 4 : 3,
  );
  html += `<div class="files" id="attachments"><input id="file" type="file" multiple hidden accept="image/png,image/jpeg,image/webp,video/mp4,video/webm,video/quicktime,video/x-matroska,.mkv,application/pdf"><div class="files" id="dropZone"><span class="hint" id="dropHint">拖放图片、视频或 PDF</span>${btn("upload", "选择图片 / 视频 / PDF")}${btn("pdfDemo", "试用示例 PDF")}</div><div class="files" id="items"></div></div><div id="pdfOptions" hidden>${field("pages", "页码（逗号分隔，留空读取全部）")}<label><input type="checkbox" id="onlyText"> 仅读取文字层</label></div>`;
  if (k === "batch") {
    html += `<div id="sharedAnswer" hidden>${area("answer", "待核验的回答（核验题共用）", "")}</div><div class="compose"><b>题目组合 <span class="num" id="questionCount"></span></b><div id="cards"></div>${btn("addQuestion", "＋ 添加题目")}</div>`;
  } else {
    html += questionFields(k);
  }
  $("editor").innerHTML = html;
  $("soft").checked = false;
  $("deadline").value = "";
  $("advanced").open = false;
  $("editRaw")?.remove();
  if (k !== "batch") {
    $("advanced").insertAdjacentHTML(
      "beforeend",
      btn("editRaw", "用 JSON 追加问题或编辑完整请求"),
    );
    $("editRaw").onclick = () => {
      try {
        const req = build();
        const soft = $("soft").checked;
        load("batch");
        $("soft").checked = soft;
        $("advanced").open = true;
        raw(req);
      } catch (e) {
        toast(e.message);
      }
    };
    if (["box", "track"].includes(k)) {
      $("pdfDemo").remove();
      $("file").accept =
        k === "track"
          ? "video/mp4,video/webm,video/quicktime,.mkv"
          : "image/png,image/jpeg,image/webp,video/mp4,video/webm,video/quicktime,.mkv";
      $("upload").textContent = k === "track" ? "选择视频" : "选择图片或视频";
      $("dropHint").textContent = k === "track" ? "拖放视频" : "拖放图片或视频";
    }
  }
  if (k === "batch") {
    $("addQuestion").onclick = () =>
      addCard("noul").querySelector("select").focus();
    $("inputMode").onchange = () => {
      revision++;
      refreshCards();
      dirty();
    };
    $("advanced").insertAdjacentHTML(
      "beforeend",
      btn("editRaw", "编辑完整请求 JSON"),
    );
    $("editRaw").onclick = () => {
      try {
        raw(build());
      } catch (e) {
        toast(e.message);
      }
    };
  } else {
    wireOptions(k);
  }
  const config = scenes[k][scene];
  for (const [id, value] of Object.entries(config.fields || {}))
    $(id).value = value;
  if (config.rows) {
    $("options").replaceChildren();
    wireOptions(k, "", config.rows);
  }
  if (config.questions) {
    cardSerial = 0;
    for (const parts of config.questions) addCard(...parts);
    refreshCards();
  }
  const sampleState = val("state");
  async function upload(list) {
    if (busy || !list.length) return;
    revision++;
    if ((await addFiles(list)) && type === k && val("state") === sampleState) {
      $("state").value = "";
      dirty();
    }
  }
  $("upload").onclick = () => $("file").click();
  $("upload").setAttribute("aria-describedby", "dropHint");
  $("file").onchange = (event) => {
    const list = [...event.target.files];
    event.target.value = "";
    upload(list);
  };
  const drop = $("dropZone");
  drop.ondragover = (event) => {
    if (!event.dataTransfer.types.includes("Files")) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = busy ? "none" : "copy";
    drop.classList.toggle("dragging", !busy);
  };
  drop.ondragleave = (event) => {
    if (!drop.contains(event.relatedTarget)) drop.classList.remove("dragging");
  };
  drop.ondrop = (event) => {
    event.preventDefault();
    drop.classList.remove("dragging");
    upload([...event.dataTransfer.files]);
  };
  if ($("pdfDemo")) $("pdfDemo").onclick = () => demo("lost-cat.pdf");
  if (config.media) demo(config.media);
  paint();
}
let cardSerial = 0;
const cards = () => all(".question-card");
function refreshCards() {
  const batch = val("inputMode") === "batch";
  $("attachments").hidden = batch;
  $("pdfOptions").hidden = batch || files[0]?.kind !== "application";
  document.querySelector('label[for="state"]').textContent = batch
    ? "测试文本（每行一条，最多 64 条）"
    : "共用材料";
  $("sharedAnswer").hidden =
    batch ||
    !cards().some((card) => val(card.dataset.prefix + "kind") === "verify");
  $("questionCount").textContent = `${cards().length} 道`;
}
function addCard(kind, values = {}, rows, after) {
  const ids = new Set(cards().map((card) => val(card.dataset.prefix + "id")));
  while (ids.has(`q${cardSerial + 1}`)) cardSerial++;
  const card = document.createElement("div"),
    p = `card${++cardSerial}-`;
  card.className = "question-card";
  card.dataset.prefix = p;
  card.innerHTML = `<div class="question-heading"><div class="question-tools">${btn(p + "up", "上移")}${btn(p + "down", "下移")}${btn(p + "copy", "复制")}${btn(p + "remove", "删除")}</div>${select(
    p + "kind",
    "题型",
    Object.fromEntries(
      Object.entries(kinds)
        .filter(([k]) => k !== "batch")
        .map(([k, [label]]) => [k, label]),
    ),
  )}${field(p + "id", "题目编号", values.id || `q${cardSerial}`)}</div><div class="question-fields"></div>`;
  if (after) after.after(card);
  else $("cards").append(card);
  const kindSelect = $(p + "kind"),
    fields = card.querySelector(".question-fields");
  kindSelect.value = kind;
  function fill(init = {}, options) {
    const kind = kindSelect.value;
    fields.innerHTML = questionFields(kind, p);
    if (kind === "verify")
      fields.insertAdjacentHTML(
        "afterbegin",
        '<p class="dim">使用上方共用材料和待核验的回答。</p>',
      );
    for (const name of ["instructions", "head", "tail"]) {
      if ($(p + name)) $(p + name).value = "";
    }
    for (const [name, value] of Object.entries(init)) {
      if (name !== "id" && $(p + name)) $(p + name).value = value;
    }
    wireOptions(
      kind,
      p,
      options || Object.keys(kinds[kind][4] || {}).map(() => ["", ""]),
    );
    refreshCards();
    dirty();
  }
  kindSelect.onchange = () => fill();
  $(p + "up").onclick = () => {
    if (card.previousElementSibling) {
      card.previousElementSibling.before(card);
      $(p + "up").focus();
      dirty();
    }
  };
  $(p + "down").onclick = () => {
    if (card.nextElementSibling) {
      card.nextElementSibling.after(card);
      $(p + "down").focus();
      dirty();
    }
  };
  $(p + "copy").onclick = () => {
    const fieldsValues = Object.fromEntries(
      [...fields.querySelectorAll("input[id],select[id]")].map((el) => [
        el.id.slice(p.length),
        el.value,
      ]),
    );
    const rows = [...fields.querySelectorAll(".option")].map((row) =>
      [...row.querySelectorAll("input")].map((i) => i.value),
    );
    if (kindSelect.value === "score") rows.forEach((row) => row.unshift(""));
    addCard(kindSelect.value, fieldsValues, rows, card)
      .querySelector("select")
      .focus();
  };
  $(p + "remove").onclick = () => {
    const next = card.nextElementSibling || card.previousElementSibling;
    card.remove();
    (next?.querySelector("select") || $("addQuestion")).focus();
    refreshCards();
    dirty();
  };
  fill(values, rows);
  return card;
}
function raw(req) {
  revision++;
  const draft = [...$("editor").childNodes];
  const edit = $("editRaw");
  edit.hidden = true;
  $("editor").innerHTML =
    area("json", "完整请求（模型固定为 Flash）", pretty(req), 18) +
    btn("back", "放弃 JSON 修改，返回题目卡片");
  $("back").onclick = () => {
    $("editor").replaceChildren(...draft);
    edit.hidden = false;
    $("inputMode").focus();
    dirty();
  };
  dirty();
}
async function demo(name) {
  const id = revision;
  try {
    const r = await fetch(name);
    if (!r.ok) throw Error();
    const blob = await r.blob();
    if (id !== revision || busy) return;
    files = [];
    if (name === "lost-cat.pdf") {
      $("state").value = "寻猫启事";
      if (type === "extract") {
        $("instructions").value = "悬赏金额是多少欧元？";
        $("value").value = "number";
      } else if (type === "noul")
        $("instructions").value = "海报在寻找一只猫吗？";
    }
    await addFiles([new File([blob], name, { type: blob.type })]);
  } catch {
    toast("示例读取失败，请手动选择文件。");
  }
}
async function addFiles(list) {
  const id = revision;
  try {
    const next = ["box", "track"].includes(type) ? [] : [...files];
    for (const file of list) {
      const mime = file.name.toLowerCase().endsWith(".mkv")
        ? "video/x-matroska"
        : file.type;
      if (
        !/^(image\/(jpeg|png|webp)|video\/(mp4|webm|quicktime|x-matroska)|application\/pdf)$/.test(
          mime,
        )
      )
        throw Error("请选择 PNG、JPEG、WebP、MP4、WebM、MOV、MKV 或 PDF");
      const kind = mime.split("/")[0];
      if (type === "track" && kind !== "video")
        throw Error("视频追踪只接受视频文件");
      if (type === "box" && kind === "application")
        throw Error("目标定位只接受图片或视频");
      if (
        file.size >
        { image: 16 * 1024 ** 2, video: 32000000, application: 32 * 1024 ** 2 }[
          kind
        ]
      )
        throw Error("图片上限 16 MiB，视频 32 MB，PDF 32 MiB");
      if (
        next.some((f) => f.kind !== kind) ||
        next.length >= (kind === "image" ? 64 : 1)
      )
        throw Error(
          "请先移除已有附件。表单支持最多 64 张图片、一个视频或一份 PDF。",
        );
      if (next.reduce((n, f) => n + f.size, file.size) > 36 * 1024 ** 2)
        throw Error("编码后请求超过 48 MiB，请减少附件");
      const data = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () =>
          resolve(reader.result.replace(/^data:[^;]*;/, `data:${mime};`));
        reader.onerror = () => reject(Error("文件读取失败"));
        reader.readAsDataURL(file);
      });
      next.push({ kind, data, name: file.name, size: file.size });
    }
    if (id !== revision || busy) return;
    revision++;
    files = next;
    showFiles();
    dirty();
    return true;
  } catch (e) {
    toast(e.message);
  }
}
function showFiles() {
  $("items").innerHTML = files
    .map(
      (f, i) =>
        `<button type="button" title="移除附件" data-file="${i}">${f.kind === "image" ? `<img alt="预览" src="${f.data}">` : ""}${esc(f.name)} ×</button>`,
    )
    .join("");
  all("[data-file]").forEach(
    (b) =>
      (b.onclick = () => {
        revision++;
        files.splice(+b.dataset.file, 1);
        showFiles();
        dirty();
      }),
  );
  $("pdfOptions").hidden = files[0]?.kind !== "application";
}
const val = (id) => $(id)?.value.trim() || "";
function check(ok, msg) {
  if (!ok) throw Error(msg);
}
function parse(s) {
  try {
    return JSON.parse(s);
  } catch {
    throw Error("JSON 格式有误，请检查双引号、括号和逗号。");
  }
}
function build(thresholds = new Map()) {
  const options = { return_meta: true };
  if (val("deadline")) options.deadline_ms = +$("deadline").value;
  if ($("json")) {
    const data = parse(val("json"));
    check(
      data && (data.questions || data.states),
      "请填写 questions 或 states",
    );
    return { ...data, model, options: { ...data.options, ...options } };
  }
  let state = val("state");
  check([...state].length <= 128000, "文本超过 128000 字符");
  const batch = type === "batch" && val("inputMode") === "batch";
  const attachments = batch ? [] : files;
  check(state || attachments.length, "请输入材料或添加文件");
  const f = attachments[0];
  let questions;
  if (type === "batch") {
    const entries = new Map();
    check(cards().length, "请至少添加一道题");
    for (const [index, card] of cards().entries()) {
      const p = card.dataset.prefix,
        id = val(p + "id"),
        kind = val(p + "kind");
      try {
        check(
          /^[\p{L}_][\p{L}\p{N}_-]*$/u.test(id),
          "题目编号须以字母或下划线开头，只能包含字母、数字、下划线和连字符",
        );
        check(!entries.has(id), "题目编号不能重复");
        check(
          !batch || !["verify", "box", "track"].includes(kind),
          "这类题请使用「一份材料，多道题」模式",
        );
        entries.set(id, buildQuestion(kind, p, f));
        if (kind === "noul")
          thresholds.set(id, Number(val(p + "threshold") || 0.5));
      } catch (e) {
        throw Error(`第 ${index + 1} 题${id ? `（${id}）` : ""}：${e.message}`);
      }
    }
    questions = Object.fromEntries(entries);
  } else {
    questions = { q1: buildQuestion(type, "", f) };
    if (type === "noul") thresholds.set("q1", Number(val("threshold") || 0.5));
  }
  const count = Object.values(questions).reduce(
    (n, q) => n + (q.type === "set" ? Object.keys(q.criteria).length : 1),
    0,
  );
  if (batch) {
    const rows = state.split("\n").filter((x) => x.trim());
    check(rows.length <= 64, "最多 64 条输入");
    check(count * rows.length <= 4096, "每次请求最多 4096 题（含多标签展开）");
    return {
      model,
      states: Object.fromEntries(
        rows.map((s, i) => ["s" + (i + 1), { state: s, questions }]),
      ),
      options,
    };
  }
  check(count <= 4096, "每次请求最多 4096 题（含多标签展开）");
  const verify = Object.values(questions).some((q) => q.type === "verify");
  const req = { model, state: state || "请根据附件回答。", questions, options };
  if (verify) {
    check(val("answer"), "请填写待核验的回答");
    req.state = { context: req.state, answer: val("answer") };
    req.roles = { context: "context", answer: "answer" };
  }
  if (f?.kind === "image") req.images = attachments.map((f) => f.data);
  if (f?.kind === "video") req.videos = [f.data];
  if (f?.kind === "application") {
    const pdf = { type: "pdf", data_base64: f.data.split(",")[1] };
    if (val("pages")) {
      pdf.pages = val("pages").split(/[,，]/).map(Number);
      check(
        pdf.pages.every((n) => Number.isInteger(n) && n > 0),
        "页码必须为正整数",
      );
    }
    if ($("onlyText").checked) pdf.read = "text";
    req.assets = { "<document>": pdf };
    if (verify) req.state.context += " <document>";
    else req.state += " <document>";
  }
  return req;
}
function buildQuestion(type, p, f) {
  const val = (id) => $(p + id)?.value.trim() || "";
  const q = { type };
  if ($(p + "instructions")) {
    q.instructions = val("instructions");
    check(q.instructions, "请填写问题指令或目标");
  }
  if ($(p + "options")) {
    const rows = [...$(p + "options").children].map((row) =>
      [...row.querySelectorAll("input")].map((i) => i.value.trim()),
    );
    const min = ["span", "set"].includes(type) ? 1 : 2,
      max = type === "score" ? 10 : 255;
    check(
      rows.length >= min && rows.length <= max,
      `请设置 ${min} 至 ${max} 项`,
    );
    check(
      rows.every(([k]) => k) &&
        new Set(rows.map(([k]) => k)).size === rows.length,
      "名称不能为空或重复",
    );
    q.criteria =
      type === "score"
        ? rows.flat()
        : Object.fromEntries(rows.map(([k, v]) => [k, v || null]));
  }
  if (type === "noul" && (val("yes") || val("no"))) {
    check(val("yes") && val("no"), "请同时填写是和否的条件");
    q.criteria = { true: val("yes"), false: val("no") };
  }
  if ($(p + "threshold") && type !== "noul")
    q.threshold = Number(val("threshold") || 0.5);
  if (type === "extract") {
    q.value = val("value");
    if (val("locale")) q.locale = val("locale");
  }
  if (type === "relation") {
    q.head = val("head");
    q.tail = val("tail");
    check(q.head && q.tail, "请填写两个实体");
  }
  if (type === "box") {
    check(f && f.kind !== "application", "请添加图片或视频");
    if (f.kind === "video") q.at = +val("at");
  }
  if (type === "track") {
    check(f?.kind === "video", "请添加视频");
    q.rate = +val("rate");
  }
  return q;
}
function winner(label, value, n, metric = "置信度") {
  return `<div class="winner between"><div>${esc(label)}<b>${esc(value)}</b></div>${Number.isFinite(n) ? `<div class="dial" style="--p:${pct(n)}"><span>${pct(n)}<small>${metric}</small></span></div>` : ""}</div>`;
}
function bars(values, title = "概率分布", best = [], legend = {}) {
  const rows = Object.entries(values || {}).sort((a, b) => b[1] - a[1]);
  return (
    `<div><b>${title}</b>` +
    rows
      .map(
        ([k, p], i) =>
          `${i === 5 ? "<details><summary>查看其余选项</summary>" : ""}<div class="meter ${best.includes(k) ? "best" : ""}"><div class="between"><span>${esc(Object.hasOwn(legend, k) ? legend[k] : k)}</span><span class="num">${pct(p)}</span></div><div class="track"><i style="width:${pct(p)}"></i></div></div>`,
      )
      .join("") +
    (rows.length > 5 ? "</details>" : "") +
    "</div>"
  );
}
function overlay(b) {
  return b
    ? `<i style="left:${100 * b.left}%;top:${100 * b.top}%;width:${100 * (b.right - b.left)}%;height:${100 * (b.bottom - b.top)}%"></i>`
    : "";
}
function answer(a, id, r, req) {
  const q = req.questions?.[id] || {},
    spans = r.spans?.[id] || [];
  if (a.error)
    return `<div class="error">单题失败：${esc(pretty(a.error))}</div>`;
  switch (a.type) {
    case "choice":
      return (
        winner("分类结果", a.choice, a.confidence) +
        bars(a.probabilities, "候选项概率", [a.choice])
      );
    case "score":
      return (
        winner(
          "综合评分",
          `${a.score.toFixed(2)} / ${Object.keys(a.legend).length - 1}`,
          a.confidence,
        ) +
        bars(
          a.probabilities,
          "各等级概率",
          [String(Math.round(a.score))],
          a.legend,
        )
      );
    case "relation":
      return (
        winner(
          `${q.head} → ${q.tail}`,
          relations.get(a.relation) || a.relation,
          a.confidence,
        ) +
        bars(
          a.probabilities,
          "关系概率",
          [a.relation],
          Object.fromEntries(relations),
        )
      );
    case "noul": {
      const threshold = result.thresholds?.get(id) ?? 0.5,
        yes = a.noul >= threshold;
      return (
        winner(
          `判定结果 · 阈值 ${threshold}`,
          yes ? "是" : "否",
          a.noul,
          "是的概率",
        ) +
        bars({ 是: a.noul, 否: 1 - a.noul }, "概率分布", [yes ? "是" : "否"])
      );
    }
    case "extract":
      return (
        winner(
          "提取结果",
          a.found < 0.5 ? "未可靠提取" : a.value,
          a.found,
          "存在概率",
        ) +
        (a.text
          ? `<div>原文　<mark>${esc(a.text)}</mark><p class="dim">${a.page ? "第 " + Number(a.page) + " 页 · " : ""}字符位置 ${Number(a.start)} – ${Number(a.end)}</p></div>`
          : "") +
        (a.box
          ? `<div class="dim">页内位置（左、上、右、下）<br>${[a.box.left, a.box.top, a.box.right, a.box.bottom].map(pct).join(" · ")}</div>`
          : "")
      );
    case "span":
    case "verify":
      return (
        (a.type === "verify"
          ? winner("回答有依据的概率", pct(a.noul))
          : winner("匹配片段", spans.length + " 处")) +
        spans
          .map(
            (x) =>
              `<div><div class="between"><b>${x.label === "unsupported" ? "缺少依据" : esc(x.label)}</b><span class="dim">${Number(x.start)} – ${Number(x.end)}　${x.probability != null ? pct(x.probability) : ""}</span></div><mark>${esc(x.text)}</mark></div>`,
          )
          .join("")
      );
    case "track":
    case "box": {
      const src = req.videos?.[0] || req.images?.[0],
        frames = a.track || [{ ...a, time: q.at || 0 }];
      if (!frames.length) return "未返回轨迹";
      return (
        `<b>${esc(q.instructions)} · ${frames.length} 个位置</b>` +
        (/^data:(image\/(jpeg|png|webp)|video\/[\w-]+);base64,/.test(src)
          ? `<div class="stage">${req.videos ? `<video muted playsinline preload="auto" src="${esc(src)}"></video>` : `<img src="${esc(src)}" alt="定位结果">`}<div class="box"></div></div>`
          : "") +
        `<div class="frames">${frames.map((x, i) => `<button data-frame="${i}">${Number(x.time)} 秒</button>`).join("")}</div><div class="details"></div>`
      );
    }
    default:
      return `<pre>${esc(pretty(a))}</pre>`;
  }
}
function render(r, req) {
  if (r.states)
    return Object.entries(r.states)
      .map(
        ([id, sub]) =>
          `<b>${esc(id)} · ${esc(pretty(req.states[id].state).slice(0, 120))}</b>` +
          render(sub, req.states[id]),
      )
      .join("");
  if (!r.answers) return `<pre>${esc(pretty(r))}</pre>`;
  const sets = Object.keys(r.sets || {});
  let html = "";
  for (const id of new Set([
    ...Object.keys(req.questions || {}),
    ...sets,
    ...Object.keys(r.answers),
  ])) {
    if (Object.hasOwn(r.sets || {}, id)) {
      const s = r.sets[id];
      html += `<article>${winner("已选标签 · " + id, s.selected.join("、") || "未选中")}${bars(s.probabilities, "各标签独立概率", s.selected)}</article>`;
      continue;
    }
    if (
      !Object.hasOwn(r.answers, id) ||
      sets.some((k) => id.startsWith(k + "."))
    )
      continue;
    const a = r.answers[id];
    const frames = a.track || [{ ...a, time: req.questions?.[id]?.at || 0 }];
    html += `<article data-frames="${esc(JSON.stringify(frames.map(({ time, box, visible, confidence }) => ({ time, box, visible, confidence }))))}">${Object.keys(req.questions || {}).length > 1 ? `<b>${esc(id)} · ${esc(kinds[a.type]?.[0] || a.type)}</b>` : ""}${answer(a, id, r, req)}</article>`;
  }
  return html || "未返回结果，请查看原始响应。";
}
function wireFrames() {
  all(".frames").forEach((group) => {
    const root = group.closest("article"),
      frames = JSON.parse(root.dataset.frames),
      video = root.querySelector("video");
    [...group.children].forEach(
      (b, i) =>
        (b.onclick = () => {
          const x = frames[i];
          [...group.children].forEach((el) =>
            el.classList.toggle("active", el === b),
          );
          if (video) video.currentTime = x.time;
          const box = root.querySelector(".box");
          if (box) box.innerHTML = overlay(x.box);
          root.querySelector(".details").textContent =
            `定位置信度 ${pct(x.confidence)}${x.visible == null ? "" : " · 可见概率 " + pct(x.visible)}${x.box ? " · 左上角 " + pct(x.box.left) + "，" + pct(x.box.top) : ""}`;
        }),
    );
    if (video) {
      video.onloadedmetadata = () => group.querySelector(".active")?.click();
      video.onerror = () => toast("浏览器无法解码该视频，请改用 H.264 MP4。");
    }
    group.firstElementChild.click();
  });
}
function paint() {
  all("[data-tab]").forEach((b) =>
    b.classList.toggle("active", b.dataset.tab === tab),
  );
  const out = $("result");
  $("stats").textContent = "";
  try {
    if (tab === "req") {
      const req = result?.req || build();
      out.innerHTML =
        '<p class="dim">附件编码在预览中省略，复制可获取完整请求。</p><pre>' +
        esc(
          JSON.stringify(
            req,
            (k, v) =>
              typeof v === "string" &&
              (k === "data_base64" || v.startsWith("data:"))
                ? "[附件编码已省略]"
                : v,
            2,
          ),
        ) +
        "</pre>";
      return;
    }
    if (busy) {
      out.innerHTML = '<div class="empty">正在请求 Mobius-1 Flash…</div>';
      return;
    }
    if (!result) {
      out.innerHTML = `<div class="empty">${svg(icons[Object.keys(kinds).indexOf(type)])}等待运行<br>点击「运行测试」查看结果</div>`;
      return;
    }
    const { res, req, error, ms } = result;
    if (tab === "res") {
      out.innerHTML = `<pre>${esc(pretty(res))}</pre>`;
      return;
    }
    if (error) {
      out.innerHTML = `<div class="error">${esc(error)}</div><pre>${esc(pretty(res))}</pre>`;
      return;
    }
    out.innerHTML =
      `<div class="between dim"><span>${result === example ? "示例结果 · 官方实测" : "本次结果 · " + ms + " 毫秒"}</span><span>Mobius-1 Flash</span></div>` +
      render(res, req);
    wireFrames();
    $("stats").innerHTML =
      `<span>输入 ${Number(res.usage?.input_tokens)} 词元</span>` +
      (res.meta
        ? `<span>排队 ${Number(res.meta.queue_ms).toFixed(1)} 毫秒</span><span>计算 ${Number(res.meta.compute_ms).toFixed(1)} 毫秒</span>`
        : "");
  } catch (e) {
    out.textContent = tab === "req" ? e.message : "无法展示，请查看原始响应。";
  }
}
function dirty() {
  result = null;
  if (tab === "res") tab = "view";
  paint();
}
$("form").oninput = dirty;
$("form").onsubmit = async (e) => {
  e.preventDefault();
  if (busy) return;
  if (!key && !hasKey) {
    $("keys").showModal();
    return;
  }
  let req, body;
  const thresholds = new Map();
  try {
    req = build(thresholds);
    body = JSON.stringify(req);
    check(
      new Blob([body]).size <= 48 * 1024 ** 2,
      "请求超过 48 MiB，请减少输入",
    );
  } catch (err) {
    toast(err.message);
    return;
  }
  const start = performance.now();
  busy = true;
  result = null;
  tab = "view";
  paint();
  const locks = all(
    "form input,form button,form select,form textarea,nav button,#clear,#reset,#scene,#historyBtn",
  );
  locks.forEach((b) => (b.disabled = true));
  $("run").textContent = "正在运行…";
  try {
    const response = await fetch(
      $("soft").checked ? "/decisions" : "/systemone",
      {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Key": key },
        body,
        signal: AbortSignal.timeout(75000),
      },
    );
    const res = await response.json();
    result = {
      req,
      res,
      thresholds,
      ms: Math.round(performance.now() - start),
    };
    if (!response.ok)
      result.error =
        `${response.status} · ` +
        ({
          401: "密钥无效，请重新配置",
          403: "访问被拒绝，请检查网络和工作台地址",
          413: "请求过大，请减少附件",
          422: "问题或输入格式不符合要求，请检查下方详情",
          429: "达到限额，请稍后重试",
          504: "排队超时，请增加等待时间",
        }[response.status] || "接口请求失败，请检查参数或网络");
    else {
      logs.unshift({
        ...result,
        type,
        time: new Date().toLocaleTimeString("zh-CN"),
      });
      logs.length = Math.min(logs.length, 10);
    }
  } catch {
    result = {
      req,
      res: {},
      error: "连接失败或超时，请确认工作台服务与网络正常。",
    };
  } finally {
    busy = false;
    locks.forEach((b) => (b.disabled = false));
    $("run").innerHTML = "运行测试 <kbd>⌘ / Ctrl ↵</kbd>";
    button("run", "M6 4l13 8-13 8z");
    paint();
    if (innerWidth <= 960) $("output").scrollIntoView();
  }
};
$("historyBtn").onclick = () => {
  $("list").innerHTML =
    logs
      .map(
        (r, i) =>
          `<button data-log="${i}">${esc(r.time)}　${kinds[r.type][0]}　${r.ms} 毫秒</button>`,
      )
      .join("") || "还没有运行记录";
  all("[data-log]").forEach(
    (b) =>
      (b.onclick = () => {
        const item = logs[b.dataset.log];
        load("batch");
        raw(item.req);
        result = item;
        paint();
        $("logs").close();
      }),
  );
  $("logs").showModal();
};
$("copy").onclick = async () => {
  try {
    const text =
      tab === "req"
        ? pretty(result?.req || build())
        : tab === "res"
          ? pretty(result?.res)
          : $("result").innerText;
    check(text, "暂无内容");
    if (navigator.clipboard) await navigator.clipboard.writeText(text);
    else {
      const field = document.createElement("textarea");
      field.value = text;
      field.style.position = "fixed";
      document.body.append(field);
      try {
        field.select();
        check(document.execCommand("copy"), "无法复制");
      } finally {
        field.remove();
      }
    }
    toast("已复制");
  } catch {
    toast("无法复制，请检查输入或剪贴板权限");
  }
};
$("clear").onclick = () => {
  revision++;
  if ($("json")) $("json").value = "";
  else {
    $("state").value = "";
    if ($("answer")) $("answer").value = "";
    files = [];
    if ($("items")) showFiles();
  }
  dirty();
};
$("reset").onclick = () => load(type, $("scene").value);
for (const event of ["dragover", "drop"])
  document.addEventListener(event, (e) => {
    if (e.dataTransfer.types.includes("Files")) e.preventDefault();
  });
all("[data-tab]").forEach(
  (b) =>
    (b.onclick = () => {
      tab = b.dataset.tab;
      paint();
    }),
);
document.onkeydown = (e) => {
  if (
    (e.metaKey || e.ctrlKey) &&
    e.key === "Enter" &&
    !document.querySelector("dialog[open]")
  ) {
    e.preventDefault();
    $("form").requestSubmit();
  }
};
async function init() {
  const [status, sample] = await Promise.all(
    ["/status", "/example.json"].map(async (url) => (await fetch(url)).json()),
  );
  hasKey = status.key;
  keyStatus();
  if (status.lan) {
    $("keyBtn").textContent = hasKey ? "共享额度" : "未配置密钥";
    $("keyBtn").onclick = () => toast("局域网使用共享密钥，请勿提交敏感信息");
  }
  example = sample;
  const {
    state,
    questions: { q1 },
  } = sample.req;
  kinds.choice.push(state, q1.instructions, q1.criteria);
  all("[data-type]").forEach((b) => (b.onclick = () => load(b.dataset.type)));
  load(type);
}
init().catch(() => toast("初始化失败，请检查工作台地址。"));
