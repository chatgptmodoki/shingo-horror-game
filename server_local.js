const express = require('express');
const { ExpressPeerServer } = require('peer');
const os = require('os');
const path = require('path');

const app = express();
const PORT = 9000;

// ゲームのHTMLや画像・音声ファイルを同一Wi-Fi内のスマホ等へ配信
app.use(express.static(__dirname));
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'shingo_no_gakkou_v27.html'));
});

const server = app.listen(PORT, '0.0.0.0', () => {
  const nets = os.networkInterfaces();
  let localIp = 'localhost';
  for (const name of Object.keys(nets)) {
    for (const net of nets[name]) {
      if (net.family === 'IPv4' && !net.internal) {
        localIp = net.address;
        break;
      }
    }
  }
  console.log('====================================');
  console.log('🏠 ローカル通信専用サーバー起動完了');
  console.log(`ゲームURL : http://${localIp}:${PORT}`);
  console.log(`入力するIP: ${localIp}`);
  console.log('====================================');
});

// ローカル通信用 PeerJS シグナリングサーバー
const peerServer = ExpressPeerServer(server, {
  path: '/shingo-local',
  allow_discovery: true
});
app.use(peerServer);


// 森のスコア管理用API
app.use(express.json());
let forestScores = [];

app.get('/api/forest-scores', (req, res) => {
  res.json({ scores: forestScores });
});

app.post('/api/forest-scores', (req, res) => {
  const item = req.body;
  if (item && item.id && typeof item.sec === 'number') {
    const idx = forestScores.findIndex(s => s.id === item.id);
    if (idx < 0) forestScores.push(item);
    else if (item.sec > forestScores[idx].sec) forestScores[idx] = item;
    forestScores.sort((a, b) => b.sec - a.sec);
    forestScores = forestScores.slice(0, 10);
  }
  res.json({ scores: forestScores });
});