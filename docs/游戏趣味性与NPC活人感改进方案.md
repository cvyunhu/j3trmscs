# 游戏趣味性与 NPC 活人感改进方案

## 一、现状简要梳理

### 已有能力
- **好感系统**：邀请同行、送礼、信箱按好感档位（素不相识→生死不离）有差分。
- **社交「交谈」**：进入各 NPC 的 hub（如 `event_hexian_hub`），可选「随便聊聊」→ 按好感档位随机一条小事件（如贺闲 6 档×10 条）。
- **主线/等级事件**：好感达标后解锁固定剧情（如「想听你说说长歌门的事」）与结局向选项。
- **组队**：战斗/救援/极端天气有「有队友」与「无队友」文案差分，极端天气按首位队友+好感取 5 条随机 1 条；战斗为通用「队友」+ 低/中/高好感三档。
- **信箱**：按好感档位随机来信/礼物，有标题、正文与奖励。

### 主要缺口（影响「活人感」与「更好玩」）
1. **无记忆与延续感**：NPC 不记得「上次聊了什么」「你选过什么」「你送过什么」；每次进 hub 开场白固定（如「贺闲在一旁练剑……」）。
2. **无情境反应**：不根据玩家状态（受伤、心情差、刚战斗归来）、是否同行、天数/天气等改变对话或选项。
3. **战斗/探索同伴文案泛化**：仅「队友」+ 好感档，没有「贺闲会说…」「白鹊会说…」的 NPC 个性台词。
4. **交谈入口单一**：点「交谈」总是进同一个 hub，无「今天他主动找你」「在你家等你」等变化。
5. **缺少双向互动**：仅有信箱是 NPC 主动联系，没有「上门拜访」「路上偶遇」等事件。
6. **选择反馈弱**：选「改日讨教」「记下了」等大多只跳转/结束，很少在后续对话里被提及。
7. **随机重复**：「随便聊聊」可能连续几天抽到同一条，无「近期已看过」的过滤或权重。

---

## 二、改进方向概览

| 方向 | 目标 | 优先级 |
|------|------|--------|
| A. 情境化开场与对话 | 根据玩家状态、是否同行、距上次见面等改变 hub 开场/选项 | 高 |
| B. 同伴剧情具名化 | 战斗/探索/极端天气中用「贺闲」「白鹊」等具体台词替代「队友」 | 高 |
| C. 轻量记忆与延续 | 用 flag 记录「上次话题」「送过喜好物」等，下次对话提及 | 高 |
| D. NPC 主动触达 | 信箱外增加「上门拜访」「今日行动中偶遇」等由 NPC 发起的事件 | 中 |
| E. 选择有回响 | 关键选项在后续事件/对话中被引用（如「你上次说想讨教剑法」） | 中 |
| F. 随机去重与权重 | 「随便聊聊」近期已触发事件降权或暂时排除，减少重复感 | 中 |
| G. 小目标与回报 | 简短委托（如帮苏茗找药材）完成后好感+奖励+一句后续感谢 | 低 |

---

## 三、具体设计建议

### 3.1 情境化 hub 开场与选项（A）

**思路**：同一 hub 的「第一句」和可选条目随情境变化，而不是永远同一段。

- **开场文案按情境分支**（在 EventView 的 `eventText` 或 hub 的 `text` 用条件拼接）：
  - 若 `party.includes(npcId)`：简短一句「他/她正与你同行，顺路过来坐坐。」再接原开场或另一段。
  - 若 `attributes.health < 50` 且该 NPC 会医术/关心（如苏茗、沐晴柔）：多一句「对方多看了你两眼：你受伤了？」
  - 若 `attributes.mood < 40`：部分 NPC 多一句关心或问「怎么了」。
  - 若「距上次进入该 hub」≥ N 天（需新增 `lastNpcHubVisitDay[npcId]` 或等价 flag）：「好久不见。」变体。
- **数据与实现**：
  - 在 `events.json` 为每个 hub 增加可选字段，如 `textIfParty`、`textIfLowHealth`、`textIfLowMood`、`textIfLongAbsence`；或在 EventView 中根据 `gameState` 与 `getBuildingLevel` 等拼出首段，再 fallback 到默认 `ev.text`。
  - 进入 hub 时若需「上次访问日」：在 `gameState` 中维护 `lastNpcHubVisitDay: Record<string, number>`，在进入 hub 时写入 `state.day`。

**效果**：同一 NPC 每次「交谈」更有情境差异，更像活人反应。

---

### 3.2 战斗/探索同伴文案具名化（B）

**思路**：有队友时，战斗结果、救援、极端天气等文案按「谁在队」出不同句子，而不是统一「队友」。

- **事件结构**：  
  保持现有 `textParty` / `textPartyByAffection`，在此基础上增加「按队友 ID 的文案表」；或为每个战斗/救援事件增加 `textByNpcId`（如 `"npc_hexian": { low: "...", mid: "...", high: "..." }`），EventView 取 `party[0]` 的 npcId 优先查该表，没有再 fallback 到 `textPartyByAffection` / `textParty`。
- **数据量**：  
  可先做 2～3 个常用队友（如贺闲、白鹊、苏茗）× 若干战斗/救援/极端天气事件，每条 3 档（low/mid/high）即可，其余仍用通用「队友」文案。
- **实现**：  
  在 `EventView.vue` 的 `eventText` 中，对战斗结果/救援事件：若 `party.length > 0`，先取 `party[0]`，再查 `ev.textByNpcId?.[npcId]?.[tier]`；没有则用现有 `textPartyByAffection` / `textParty`。

**效果**：同一次战斗，带贺闲与带白鹊看到的叙述不同，更有人味。

---

### 3.3 轻量记忆与延续（C）

**思路**：用少量 flag 或状态记录「发生过的事」，在后续对话里提及，形成延续感。

- **可记录的项**（示例）：
  - `last_topic_<npcId>`：上次「随便聊聊」选中的随机事件 id 或主题 key（如 `hexian_sword`）。
  - `gift_favorite_given_<npcId>`：是否送过该 NPC 的喜好物（已有送礼逻辑，可在此设 flag）。
  - `promised_<npcId>_<thing>`：玩家选过「改日讨教」「下次带你看」等，thing 为简单 key。
- **在对话中的使用**：
  - hub 开场或「随便聊聊」后的选项：若存在 `last_topic_hexian === 'hexian_sword'`，可多一句「上次你说想讨教剑法……」或随机事件池中增加「续上次」小事件。
  - 送礼后：下次进入该 NPC 对话时，若 `gift_favorite_given_hexian`，可随机一句「你上次送的琴谱，我一直在练。」（写在 npc 的随机池或 hub 的 conditional 选项里。）
- **实现**：  
  在 `eventEngine` 的 `applyOptionEffects` 或 EventView 的选项处理里，对特定选项写入上述 flag；在 `getOptionsForEvent` 或 eventText 中根据 flag 显示不同选项/文案；events.json 中对应选项加 `condition.flag` / `setFlag`。

**效果**：NPC 会「记得」上次聊过什么、你送过什么、你答应过什么，活人感明显提升。

---

### 3.4 NPC 主动触达（D）

**思路**：除了信箱，增加「NPC 来找你」或「今日行动里先遇到 NPC」的入口。

- **上门拜访**：  
  某日进入「家园」时，若满足条件（如该 NPC 好感≥某值、未在队、随机概率），先弹一段「贺闲在门口等你」之类的小事件，再进家园；或在家园增加「有人来访」按钮/事件，由当日随机或条件决定是谁。
- **今日行动中偶遇**：  
  选「今日行动」后，在进入 `event_daily_entry` 或当日第一个行动前，按概率插入「路上遇到苏茗，她塞给你一包药材」等，再进正常流程。
- **实现**：  
  新事件 id（如 `event_npc_visit_hexian`），在 DailyFlow 或 EventView 的 watch 中，当进入家园/今日行动时做概率与条件判断，满足则 `router.replace` 到该事件；事件内选项「进屋坐」「改日再聊」等，再回到家园或当日行动。

**效果**：关系不再只是玩家单方面点「交谈」，NPC 会主动出现，关系更对等。

---

### 3.5 选择有回响（E）

**思路**：部分关键选项在后续事件里被引用，让选择有「被记住」的感觉。

- **示例**：  
  玩家在贺闲 hub 选了「改日讨教」，则设置 `promised_hexian_sword`；下次进入贺闲随机池或 hub 时，若该 flag 存在，可触发一次「上次你说要讨教剑法，今天要试试吗？」的专属小事件，完成后清除或保留 flag 避免重复。
- **实现**：  
  与 3.3 相同，依赖 flag + 条件选项/条件文案；events.json 中增加少量「续前缘」事件即可。

**效果**：选项有后续反馈，减少「选了就没了」的空洞感。

---

### 3.6 随机去重与权重（F）

**思路**：降低「随便聊聊」在短时期内重复同一条的概率。

- **方案一**：  
  为每个 NPC 维护「近期已触发的随机事件 id 集合」（如最近 3 次或最近 5 天内触发的），抽选时排除该集合，缺省再回退到全池。
- **方案二**：  
  不排除，而是对「近期已触发」的事件在权重上打折（如权重×0.2），未触发的保持 1.0，再按权重随机。
- **实现**：  
  `gameState` 中增加 `lastNpcRandomEventIds: Record<string, string[]>`（或按 day 存），在 EventView 的 `tryHexianRandom` 等逻辑里：先根据当前池与「近期已选」过滤或调权，再 `pick`；选中后把该 eventId 推入 `lastNpcRandomEventIds[npcId]` 并保留最近 N 条。

**效果**：连续几天找同一 NPC 聊天，不会总看到同一句，体验更自然。

---

### 3.7 小目标与回报（G）

**思路**：给 NPC 增加非常轻量的「委托」，完成后再给一句感谢与好感/物品奖励。

- **示例**：  
  苏茗：「若你搜到 XX 药材，可以带给我。」玩家在探索中获得该物品后，社交里苏茗多一个选项「这是你要的药材」，交出物品后触发感谢事件并加好感与奖励。
- **实现**：  
  在对应 NPC 的 hub 选项中加 `condition.type === 'item', key: 'rare_herb', value: 1`，`nextEventId` 指向新事件「苏茗收下药材」；该事件内 `cost` 扣物、`npcAffection` 加、`reward` 可选，并 `setFlag` 如 `doctor_herb_delivered`，后续可再根据 flag 在对话里加一句「多谢你上次的药材」。

**效果**：与 NPC 之间多一层「互相帮忙」的循环，而不只是聊天与送礼。

---

## 四、实施优先级与依赖

| 阶段 | 内容 | 依赖 |
|------|------|------|
| 1 | 战斗/探索/极端天气「按队友 ID」的具名文案（B）+ 轻量记忆 flag 与 1～2 处「上次送过/聊过」的引用（C 部分） | 无 |
| 2 | hub 情境化开场（A）：同行/低血/低心情/多日未见 的文案或选项 | 可选：lastNpcHubVisitDay |
| 3 | 随机去重或权重（F） | 可选：lastNpcRandomEventIds |
| 4 | NPC 主动触达（D）：上门或偶遇 1～2 个 NPC | 无 |
| 5 | 选择回响（E）：1～2 个「你上次说…」的续写事件 | 依赖 C 的 flag |
| 6 | 小委托（G）：1 个 NPC 的「带东西」任务 | 无 |

建议先做 **阶段 1**，再视文案与数据量做 **阶段 2、3**；D、E、G 可穿插迭代。

---

## 五、数据与代码改动要点（汇总）

- **gameState**：  
  可选新增 `lastNpcHubVisitDay: Record<string, number>`、`lastNpcRandomEventIds: Record<string, string[]>`；记忆类用现有 `flags` 即可（如 `last_topic_hexian`、`gift_favorite_given_hexian`）。
- **events.json**：  
  为部分事件增加 `textByNpcId`、hub 的 `textIfParty` / `textIfLowHealth` 等；新事件「NPC 拜访」「续上次话题」「小委托完成」。
- **eventEngine**：  
  支持按 flag 显示/隐藏选项或分支；`applyOptionEffects` 中对特定选项写 `last_topic_*`、`gift_favorite_given_*`、`promised_*`。
- **EventView**：  
  `eventText` 中战斗/救援优先取 `textByNpcId[party[0]][tier]`；hub 开场按 `party`、`attributes`、`lastNpcHubVisitDay` 拼情境句；进入 hub 时更新 `lastNpcHubVisitDay`；随机池抽选时用 `lastNpcRandomEventIds` 做排除或权重。
- **DailyFlow / EventView watch**：  
  进入家园或今日行动时，按条件与概率插入「NPC 拜访」「路上偶遇」事件。

以上方案在不大改架构的前提下，可逐步落地，优先提升「NPC 活人感」和「选择有回响」，再扩展主动触达与小目标，使游戏更好玩、互动更自然。
