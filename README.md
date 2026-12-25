# 山河数览 · 中国 GDP 地图

[查看全国地图](https://zhoudongliang-lut.github.io/shanhe-gdp/) · [广东、江苏、浙江地图对比](https://zhoudongliang-lut.github.io/shanhe-gdp/#year=2025&metric=pc&vs=44,32,33&section=compare)

Vue 3 + TypeScript + Vite + Apache ECharts。纯静态站点，无服务端和数据库。地图按需加载，页面地址保留年份、指标、选区和对比列表。

- 点击省份下钻，选择城市查看数值、来源和统计口径。直辖市按全市统计。
- 地区对比使用 [Reka UI](https://reka-ui.com/) 搜索省市。支持中文、全拼和首字母，输入省名可列出省内城市。拼音索引由 pinyin-pro 在构建时生成。
- 最多并排对比 5 个省市，支持独立缩放、五年趋势、明细表和 CSV 导出。
- 人均 GDP 以当年全国人均值为基准，绿色表示达到或超过基准，红色表示低于基准。总量使用蓝色分档。灰色表示未收录。

## 运行和部署

使用 Node.js 24 和 npm。

```sh
npm ci
npm run dev
npm run build
npm run preview
```

推送到 main 后，GitHub Actions 校验数据、检查类型、构建并部署 dist。Fork 后在 Settings → Pages 中将 Source 设为 GitHub Actions。也可将 dist 部署到任意静态服务器。Vite 使用相对路径，支持仓库子目录。

## 数据维护

编辑 data/data.csv 后重启开发服务器。npm test 会检查年份、重复记录、地区名称、边界匹配、链接格式和数值，并生成 src/snapshot.json。src/meta.json 记录地区名称和分省汇编链接。public/geo 存储按行政代码索引的中心点与多边形，src/geo.ts 投影后注册到 ECharts。

| 年份 | 收录总量的地级地区 | 收录人均值的地级地区（含估算） |
| --- | ---: | ---: |
| 2021 | 331 | 227 |
| 2022 | 331 | 264 |
| 2023 | 331 | 283 |
| 2024 | 331 | 279 |
| 2025 | 332 | 305 |

全国及 31 个省级地区五年均有数据。固定 333 个地级地区，未单列省直辖县级单位。港澳台未收录同口径指标。全国采用各年统计公报，省级参考江苏统计年鉴和分省汇编，地级来源包括地方统计公报、聚汇数据和鸥维数据。现价数据未统一追溯修订，各市加总可能与省级值不同。

星号表示估算或预计。部分人均值按 GDP（亿元）除以常住人口（万人）再乘 10,000 推算，优先使用相邻两年末均值，部分采用当年末人口。缺失不作零值处理。人均 GDP 不代表个人收入。

## 许可与致谢

项目代码采用 [MIT](LICENSE)。统计资料与 [DataV GeoAtlas](https://datav.aliyun.com/portal/school/atlas/area_selector) 地图边界不在代码许可范围内，权利归原提供方。地图为统计可视化示意，非标准地图。第三方软件遵循各自许可证。

## 经济探索

- [地图时光机](https://zhoudongliang-lut.github.io/shanhe-gdp/) 支持拖动年份和三档速度播放。
- [增长地图](https://zhoudongliang-lut.github.io/shanhe-gdp/#section=growth) 使用末年值除以基期值再减一，展示现价累计变化，不代表实际经济增速。
- [动态排行](https://zhoudongliang-lut.github.io/shanhe-gdp/#section=race) 固定每个指标五年均有数据的省级或城市样本，展示前 12 名和完整表格。视频由支持 MediaRecorder 的浏览器录制，导出时请保持页面可见。
- [均衡度](https://zhoudongliang-lut.github.io/shanhe-gdp/#section=balance) 对省内有数据的地级地区等权计算人均 GDP 总体标准差与均值之比。受缺失样本影响，不衡量居民收入差距。
- [城市四象限](https://zhoudongliang-lut.github.io/shanhe-gdp/#section=matrix) 用当年双指标齐全样本的总量中位数和全国人均值分区，气泡按两项指标反推的人口规模绘制。
- [城市体检](https://zhoudongliang-lut.github.io/shanhe-gdp/#section=report&p=33&c=330100) 在浏览器内生成 1080 × 1440 PNG。年度排名按当年有效值，可比排名按五年完整样本。相似城市按两项相对差距的最大值升序选取。

城市样本包含 333 个地级地区和 4 个直辖市。星号标注估算或预计，数据来源与版本见站内说明。所有计算、图片和视频导出均在本地浏览器完成。
