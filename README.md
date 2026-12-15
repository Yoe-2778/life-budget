# 人生预算局

一个关于生活取舍的互动小测试：先用 10 枚筹码安排理想生活，再抽一张生活事件卡，重新调整预算，最后读一读自己的生活小票。

## 在线运行

直接打开 `index.html` 即可。推荐通过静态服务器运行：

```sh
npx serve .
```

## 本地开发

```sh
node -e "require('http').createServer((req,res)=>{const fs=require('fs');const path=req.url==='/'?'index.html':req.url.slice(1);fs.readFile(path,(e,d)=>{res.statusCode=e?404:200;res.end(e?'Not found':d)})}).listen(3000)"
```

### 文件说明

- `index.html`：页面结构与玩法
- `budget.js`：筹码、事件卡、流程和 PNG 小票下载
- `reading.js`：结果解读文案
- `budget.css`：响应式样式
- `cover.svg`：封面插画
- `wechat-reward.jpg`：结果页赞赏码

支持电脑和手机窄屏；进度保存在当前浏览器，不上传答题选择。
