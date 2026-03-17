# 剑网三·末世重生

单机 APK 同人小游戏。重生在末世降临前三天，觉醒剑网三系统，通过物资收集、选项分支、骰子跑团、家园建设、NPC 社交与成就生存下去。

## 运行与构建

```bash
npm install
npm run dev      # 开发
npm run build    # 打包 Web
npm run preview  # 预览打包结果
```

## 打包为 Android APK

1. 构建 Web：`npm run build`
2. 添加 Android 平台（首次）：`npx cap add android`
3. 同步：`npx cap sync`
4. 打开 Android Studio 或运行：`npx cap run android`

APK 输出在 `android/app/build/outputs/apk/`。

## 功能概览

- **角色创建**：姓名、体型（成男/成女/少年/少女）、门派（天策/纯阳/万花等），影响 Roll 加成
- **事件与选项**：剧情分支、骰子判定（1d20 + 体型 + 门派 + 属性修正）
- **存档/读档**：3 个存档位，主菜单新游戏/读档
- **背包与物资**：物品获得/消耗，与事件选项挂钩
- **家园**：建筑升级、每日产出
- **NPC 社交**：好感度、对话事件
- **养成**：体力/心情等属性，影响 Roll
- **成就**：达成条件自动解锁
- **Roguelike**：探索随机事件池、多日流程、结局后返回主菜单

## 技术栈

- Vue 3 + TypeScript + Vite
- Vue Router（Hash）
- Capacitor 6（Android）
