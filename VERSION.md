# 飞鸽谣·诗谶版本记录

线上地址会随 `main` 分支持续更新。

## v1.5.4

- 更新时间：2027-01-02
- 线上体验：[GitHub Pages](https://bing-chao-huang.github.io/preview-576bbf791b/)
- 代码仓库：[GitHub Repository](https://github.com/bing-chao-huang/preview-576bbf791b)
- 更新概述
  - 重做「柳下伏刀」机关，替换原推箱子操作，沿雨痕依次划出三处刀痕
  - 增加刀痕冷银反光、水花、金尘和收束回锋演出，支持中途松手后续划
  - 保持柳下伏刀与后续「柳探事！」剧情衔接，其他已发布节点不变
  - 完成 1440×810、844×390、390×844 三种尺寸动态回归

## v1.5.3

- 更新时间：2027-01-02
- 线上体验：[GitHub Pages](https://bing-chao-huang.github.io/preview-576bbf791b/)
- 代码仓库：[GitHub Repository](https://github.com/bing-chao-huang/preview-576bbf791b)
- 更新概述
  - 将已验收的「换令交锋」接入正式剧情，保留原有节点与分支结构
  - 刀鞘、刀身、刀柄和背面诗令独立分层，拔鞘沿刀轴惯性飞出
  - 增加沿刀刃蔓延的裂纹特效、六片碎裂、翻面磁吸、重铸扫光与读令反馈
  - 完成 1440×810、844×390、390×844 三种尺寸的动态流程回归
  - 未涉及的已发布节点保持原实现

## v1.4.3

- 更新时间：2026-12-31
- 线上体验：[GitHub Pages](https://bing-chao-huang.github.io/preview-576bbf791b/)
- 代码仓库：[GitHub Repository](https://github.com/bing-chao-huang/preview-576bbf791b)
- 更新概述
  - 移除周府内室左侧常驻烛台，避免静态烛台遮挡和突兀感
  - 烛下盟约交互灯改为案前目标位置渐显，先起暖光，再显烛台与火焰，不再横向平移
  - 修复周府交互节点的背景拉伸，交互前、中、后统一保持等比 `cover` 铺满
  - 保持周府背景、人物和交互完成后的镜头连续，未改其他剧情节点

## v1.4.2

- 更新时间：2026-12-31
- 线上体验：[GitHub Pages](https://bing-chao-huang.github.io/preview-576bbf791b/)
- 代码仓库：[GitHub Repository](https://github.com/bing-chao-huang/preview-576bbf791b)
- 更新概述
  - 优化移动端动画帧率、Canvas 缩放和 Live2D 纹理初始化，减轻手机卡顿
  - 横屏体验按钮增加系统横屏锁定，并保留 iOS/微信 WebView 的 CSS 兼容回退
  - 减少场景切换时的背景预加载数量，降低瞬时内存和解码压力

## v1.4.1

- 更新时间：2026-12-30
- 线上体验：[GitHub Pages](https://bing-chao-huang.github.io/preview-576bbf791b/)
- 代码仓库：[GitHub Repository](https://github.com/bing-chao-huang/preview-576bbf791b)
- 更新概述
  - 修复 `escape-02` 林子方语音切片，移除结尾滴滴声并更新口型时间轴
  - 收录已验收的完整角色对白音频与当前交互版本
  - 保留 v1.4.0 的 Live2D、星轨调试和节点音频能力

## v1.4.0

- 更新时间：2026-12-30
- 线上体验：[GitHub Pages](https://bing-chao-huang.github.io/preview-576bbf791b/)
- 代码仓库：[GitHub Repository](https://github.com/bing-chao-huang/preview-576bbf791b)
- 更新概述
  - 接入五位已验收的 Ink Live2D 角色模型，并统一模型、表情与动作绑定
  - 接入杨万里 `letter-03 / 04 / 06 / 07 / 08` 对白音频，`letter-05` 保留藏头诗互动
  - 恢复自然打字机字幕节奏，字幕与对白音频各自独立播放
  - 星轨增加剧情、互动、分支和结局节点标识
  - 星轨增加调试模式，可直达任意节点或进入互动前一节
  - 更新剧情节点编辑表、角色映射和本地资源检查

## 版本约定

- `1.x.0` 表示一轮可体验功能或内容版本
- `1.x.1` 表示线上问题修复和小幅调整
- 每次发布保留本文件中的历史条目，线上地址默认指向最新 `main` 版本
