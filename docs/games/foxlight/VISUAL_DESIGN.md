# Visual Design: 星光小狐狸

**Concept-Derived Visual Tags**: #paper-cut-silhouette, #warm-nocturnal-garden, #elastic-light-trails

## 1. Visual Concept

一座会呼吸的折纸夜间花园：奶油金色的小狐狸在深青背景里穿行，金色星星像暖灯，白色幽灵缓慢逼近，发光道具像等待拆开的礼物。

## 2. Color Palette

| Role | Color | Hex | Usage |
| :--- | :--- | :--- | :--- |
| Night garden | 深青黑 | `#071A24` | 背景、低对比雾层 |
| Protagonist | 奶油金 | `#FFD18A` | 小狐狸主体、方向感和尾迹 |
| Reward | 星光黄 | `#FFE56B` | 星星、得分粒子、连击强调 |
| Threat | 幽灵白 | `#EEF8F4` | 幽灵、危险脉冲、结束反馈 |
| Positive / dash | 薄荷绿 | `#7BE0C3` | 冲刺残影、保护泡泡、道具与勇敢奖励 |

## 3. Object Rendering Specifications

- 所有对象使用统一 3px 深色墨线与轻微错位阴影，形成纸片叠层感。
- 小狐狸由圆润身体、三角耳朵、围巾和长尾巴组成；移动时朝速度方向倾斜，尾巴滞后摆动。
- 星星是圆角四角形，金色内芯与柔和外光；旋转速度很慢，保持可识别。
- 幽灵由圆润上半身和波浪下摆组成，奶油白色发光，带深色眼睛与轻笑；Y 震退时身体拉长。
- 发光道具是三色圆形光球：金色内芯代表磁铁，薄荷圆环代表泡泡，奶油水滴代表减速。
- 原减速水滴改为定身水滴；新增珊瑚色弹丸形道具，内部使用向右的星光子弹符号。
- 行星是带环带和陨坑的大型圆形地标，部分带椭圆星环；实体陨石使用深青灰多边轮廓与薄荷微光。
- 星云是低透明度青紫径向雾，虚线边界缓慢流动；小地图使用同角色但缩小后的标记。
- AI 光灵使用低饱和柔和色的圆形渐变身体、深色眼睛和姓名标签；体型会直接改变轮廓大小。追击与逃跑状态用少量符号表达，不使用大面积文字。
- 半径超过 78 的 AI 会标记“巨无霸”，被 Y 震退后显示“眩晕”。幽灵进入约 300 单位范围后，屏幕边缘以高频黄色脉冲闪烁。
- 分屏模式用一条细竖向分隔线切开画面，左下角常驻 P1/P2 标记；两个摄像机各自有危险渐晕和缩放。P2 小狐狸使用薄荷色身体和金色围巾。
- 技能状态改为贴左边缘的竖向圆键侧栏，只保留手柄字母；可用键用技能色发光，不可用置灰，冷却通过外圈圆环填充表达。
- 冲刺期间每两帧留下一个降低透明度的薄荷色狐狸轮廓。

## 4. Background & Environment

背景分三层：低对比青黑渐变、缓慢漂移的雾弧和花园边缘的小光点。中心 60% 区域保持干净；装饰主要集中在边缘。危险逼近时只在画面边缘出现淡白色渐晕，不遮挡玩法。

## 5. Feedback Effects

| Event | Visual Response | Tag Reference |
| :--- | :--- | :--- |
| Score gain | 金色扩散环、六颗小光点、分数向上弹起 | #elastic-light-trails |
| Damage | 短暂屏幕震动、珊瑚冲击环、画面渐暗、手柄强震 | #warm-nocturnal-garden |
| Near miss | 薄荷色火花沿危险轮廓掠过，勇敢奖励弹字 | #elastic-light-trails |
| Game over | 狐狸缩小并坐倒，花园雾层收暗，结束面板淡入 | #paper-cut-silhouette |
| State change | 冲刺与道具使用有不同手柄震动强度；隐身为半透明闪烁；Y 震退有大幅扩散环 | #elastic-light-trails |
| Casting | A 出现薄荷环绕光点；B 出现三层收拢奶油光环；Y 出现珊瑚蓄力环、身体放大与轻微抬升 | #motionviz-energy-glow-build |
| Accelerate | RT/LT 越深，薄荷色速度线越长、越亮 | #motionviz-afterimage-trail |

## 6. Relationship with Visual Tags

折纸剪影决定统一轮廓与少量几何层；夜间花园决定深青底色、边缘雾层和暖色光源；弹性光迹决定尾巴、冲刺残影、拾取扩散和分数弹字。

## 7. AI-Generated Look Suppression Rules

### 7.1 Visual Hierarchy Rules

- Protagonist: 奶油金、最大动态轮廓、持续摆尾。
- Threat: 白色漂浮幽灵，移动趋势朝向玩家。
- Reward: 高亮黄色旋转四角星。
- 2-second recognition check: 不看 HUD、不读文字时，仍能通过颜色、形状和运动区分三者。

### 7.2 Limits on Familiar Template Symbols

- Adopted familiar elements (max 2): 四角星、圆形角色身体。
- Replaced unique element: 危险物被画成白色折纸幽灵；道具以三种简单几何符号区分能力；手柄震动按拾取、冲刺、能力、震退和失败分级。

### 7.3 UI-Independent Feedback

| Event | Non-UI visual response | Intensity |
| :---- | :--------------------- | :-------- |
| Score | 金色扩散环、星星碎片、尾巴伸长 | Medium |
| Damage | 珊瑚环、屏幕震动、角色缩小 | High |
| Near miss | 薄荷火花、危险轮廓闪亮、勇敢弹字 | Medium |

### 7.4 Composition and Gaze Guidance

- Initial focal point: 画面中央偏左的小狐狸。
- Visual flow: 从狐狸尾巴流向最近的星星或道具，再延伸到边缘逼近的白色幽灵。
- Anti-center-clutter implementation: 背景雾弧和装饰光点只在边缘或低透明度层，玩法对象之间保持足够负空间。

## 8. Asset Handoff

- Procedural: 小狐狸、星星、发光道具、白色幽灵、花园背景、粒子、冲刺残影、保护泡泡和冲击环全部由 Canvas 几何图形绘制。
- Future assets: 若后续需要正式精灵图，保留角色奶油金/珊瑚粉/薄荷绿的色相关系，并优先制作小狐狸跑动与尾巴摆动的 6-8 帧循环。
- Acceptable readability: 在 480px 宽的画面中仍能仅凭轮廓与颜色识别玩家、奖励和危险。
