// Render / オンライン配信用サーバー (server_online.js)
// ゲーム画面の配信 ＋ PeerJS中継サーバー ＋ 森サバイバル共有ランキングAPI 一体型
const http = require('http');
const path = require('path');
const fs = require('fs');
const express = require('express');
const { ExpressPeerServer } = require('peer');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.static(__dirname));

// トップページでゲームHTMLを返す
app.get('/', (req, res) => {
  const htmlCandidates = ['恐怖の学校.html', 'shingo_no_gakkou_v45.html', 'index.html'];
  for (const name of htmlCandidates) {
    const p = path.join(__dirname, name);
    if (fs.existsSync(p)) {
      return res.sendFile(p);
    }
  }
  res.status(404).send('ゲームHTMLファイルが見つかりません。');
});

// ヘルスチェック用（スリープ対策・起動確認用）
app.get('/health', (req, res) => res.json({ status: 'ok', time: Date.now() }));

// 森サバイバル共有ランキングAPI（メモリ保持）
let forestScores = [];
app.get('/api/forest-scores', (req, res) => {
  res.json({ scores: forestScores });
});
app.post('/api/forest-scores', (req, res) => {
  const { id, name, sec, ts } = req.body || {};
  if (!id || typeof sec !== 'number') {
    return res.status(400).json({ error: 'invalid payload' });
  }
  const idx = forestScores.findIndex(s => s.id === id);
  const entry = {
    id: String(id).slice(0, 20),
    name: String(name || id).slice(0, 12),
    sec: Math.floor(sec),
    ts: ts || Date.now()
  };
  if (idx >= 0) {
    if (entry.sec > forestScores[idx].sec) forestScores[idx] = entry;
  } else {
    forestScores.push(entry);
  }
  forestScores.sort((a, b) => b.sec - a.sec);
  forestScores = forestScores.slice(0, 10);
  res.json({ scores: forestScores });
});

const server = http.createServer(app);

// PeerJS中継サーバーを /shingo-online パスでマウント
const peerServer = ExpressPeerServer(server, {
  path: '/',
  allow_discovery: true
});
app.use('/shingo-online', peerServer);

server.listen(PORT, '0.0.0.0', () => {
  console.log(`==================================================`);
  console.log(` しんごの学校 オンラインサーバー起動完了！ (PORT: ${PORT})`);
  console.log(`==================================================`);
});