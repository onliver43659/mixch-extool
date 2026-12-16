let hls = null; // hls.min.js格納
let lastTime = 0; // フリーズ対策用のhlsの最終時間記録用
let freezeCount = 0; // フリーズした回数保持用
let is_vertical = true; // 縦画面か同課のフラグ
let menuMode = 1; // メニュー画面切り替えカウンター
let is_recBtn = false; // 録画ボタンの状態フラグ
let is_rec = false; // 録画の状態フラグ
const freezeRecTime = CONFIG.freezeRecTime ?? 15; 
const video = document.getElementById("video");
const cwidth = CONFIG.player.width - 20 ?? 390; //コメントビューアの横幅
const tickerSec = CONFIG.tickerSec ?? 15; // ティッカーの速度

// URLのパラメーターを取得する(？以降)
const params = new URLSearchParams(location.search);

// urlパラメータの読み込み
const src = params.get("url");
const title = params.get("title");
const userid = params.get("userid");

document.title = title || "HLS Player"; // ウインドウタイトル

function connectHLS() {
    if (Hls.isSupported()) {
        if (hls) { // ストリーミングのデストロイ
            hls.destroy();
            hls = null;
        }

        hls = new Hls();

        hls.loadSource(src);
        hls.attachMedia(video);

        hls.on(Hls.Events.MANIFEST_PARSED, () => {
            video.play();
            console.log("HLS接続成功");
        });

        hls.on(Hls.Events.ERROR, (event, data) => {
            if (data.fatal) {
                console.log("HLSエラー:", data);

                setTimeout(() => {
                    connectHLS();
                }, 3000);
            }
        });
    } else if (video.canPlayType("application/vnd.apple.mpegurl")) {
        video.src = src;
    }
}

// 初回接続
connectHLS();

// 標準のビデオコントロールを使用しない
video.controls = false;

// 要素の読み込み
const volumeBox = document.getElementById("volumeBox");
const ticker = document.getElementById("ticker");
const recBox = document.getElementById("recBox");
const profile = document.getElementById("profile");
const reconnect = document.getElementById("reconnect");
const transpose = document.getElementById("transpose");
const tickerText = document.getElementById("ticker-text");
const recording = document.getElementById("recording");
const rectime = document.getElementById("rectime");
const volume = document.getElementById("volume");
const mute = document.getElementById("mute");
const comment = document.getElementById("comment");
const hamburg = document.getElementById("hamburg");
const chatWindow = document.getElementById("chatWindow");
const compoji = document.getElementById("pojition");
volume.value = Math.max(0, Math.min(1, CONFIG.volume)); // 初期ボリュームをUIに反映
video.volume = Number(volume.value); // 初期ボリュームを設定

// ボリューム変更
volume.addEventListener("input", () => {
    video.volume = Number(volume.value);

    if (video.volume > 0) {
        video.muted = false;
        mute.textContent = "🔊";
    }

});

// マウスホイールでのボリュームの変更
video.addEventListener("wheel", (e) => {
    e.preventDefault();

    let val = Number(volume.value);

    if (e.deltaY < 0) {
        val += 0.05; // 上スクロールで音量アップ
    } else {
        val -= 0.05; // 下スクロールで音量ダウン
    }

    volume.value = Math.max(0, Math.min(1, val));
    video.volume = Number(volume.value);
}, { passive: false });

// テロップスクロールスピード変更
tickerText.style.animation = `ticker-scroll ${tickerSec}s linear infinite`;

// ミュート切替
mute.addEventListener("click", () => {
    video.muted = !video.muted;
    mute.textContent = video.muted ? "🔇" : "🔊";
});

// 強制再接続時の録画停止待機
function waitRecording() {
    return new Promise(resolve => {
        const timer = setInterval(() => {
            if (is_rec === false) {
                clearInterval(timer);
                resolve();
            }
        }, 100);
    });
}

// 強制再接続
reconnect.addEventListener("click", async () => {
    if (hls) {
        if (is_rec === true) {
            recordingBotton()
            await waitRecording();
        }
        console.log("再接続");
        connectHLS();
    }
});

// 縦画面-横場面切替
transpose.addEventListener("click", () => {
    is_vertical = !is_vertical;

    transpose.textContent = is_vertical ? "▭" : "▯";

    if (is_vertical) {
        window.resizeTo(CONFIG.player.width, CONFIG.player.height);
        video.style.transform = "";
        video.style.width = "100vh";
        video.style.height = "100vw";
        pojition.textContent = "⬇";
        div.style.top = "0px";
        div.style.right = "0px";
    } else {
        window.resizeTo(CONFIG.player.height - 24, CONFIG.player.width + 24);
        video.style.transform = "none";
        video.style.width = "100%";
        video.style.height = "auto";
        pojition.textContent = "⬅";
        div.style.top = "0px";
        div.style.right = "0px";
    }
});

// 録画の開始と終了
recording.addEventListener("click", () => {
    recordingBotton();
});

function recordingBotton() {
    // 録画停止直後の再録画禁止
    if (is_recBtn === false && is_rec) {
        return
    }

    is_recBtn = !is_recBtn;
    recording.textContent = is_recBtn ? "🔴録画中" : "✖録画禁止";
    
    if (is_recBtn){
        recStart()
    }
}

// コメント欄の表示非表示
comment.addEventListener("click", () => {
    comment.textContent = comment.textContent == "💬" ? "🗨️" : "💬";
    div.style.display = comment.textContent == "💬" ? "flex" : "none";
});

// コメント欄の位置変更
pojition.addEventListener("click", () => {
    if (is_vertical) {
        pojition.textContent = pojition.textContent == "⬇" ? "⬆" : "⬇";
        div.style.top = pojition.textContent == "⬇" ? "0px": "460px";
    } else {
        pojition.textContent = pojition.textContent == "➡" ? "⬅" : "➡";
        div.style.right = pojition.textContent == "➡" ? `${window.innerWidth - div.offsetWidth}px` : "0px";       
    }

});

// ハンバーグメニュー(≡)切り替え
hamburg.addEventListener("click", () => {
    menuMode = (menuMode + 1) % 4;
    ticker.style.display = menuMode === 1 ? "flex" : "none"; // ティッカーボックス
    volumeBox.style.display = menuMode === 2 ? "flex" : "none"; // ボリュームボックス
    recBox.style.display = menuMode === 3 ? "flex" : "none"; // 録画ボックス
});

// 公式チャットウインドウを開く
chatWindow.addEventListener("click", () => {
    chrome.runtime.sendMessage({
        action: "openChat",
        url: `https://mixch.tv/u/${userid}/live/chat`,
    });
});

// 公式アカウントを開く
profile.addEventListener("click", () => {
    chrome.runtime.sendMessage({
        action: "profileOpen",
        url: `https://mixch.tv/u/${userid}`,
    });
});

// スクリーンショット
document.getElementById("screenshot").addEventListener("click", () => {
    const canvas = document.createElement("canvas");

    const w = video.videoWidth;
    const h = video.videoHeight;

    canvas.width = is_vertical ? h : w;
    canvas.height = is_vertical ? w : h;

    const ctx = canvas.getContext("2d");

    if (is_vertical) {
        ctx.translate(h / 2, w / 2);
        ctx.rotate(Math.PI / 2);
        ctx.drawImage(video, -w / 2, -h / 2, w, h);
    } else {
        ctx.drawImage(video, 0, 0, w, h);
    }

    // 保存
    const a = document.createElement("a");
    a.href = canvas.toDataURL("image/png");
    a.download = `mixch${userid}-${timeStamp()}.png`;
    a.click();

    // プレビュー
    const presec = CONFIG.sshotSec ?? 3;
    if (presec) {
        const view = document.createElement("img");
        view.src = canvas.toDataURL("image/png");
        view.style.bottom = "40px";
        view.style.right = "0px";
        view.style.width = "60%";
        view.style.height = "auto";
        view.style.position = "fixed";
        view.style.zIndex = "9999999";//1
        document.body.appendChild(view);

        setTimeout(() => {
            view.remove();
            a.remove();
        }, presec * 1000);
    }
});

// ファイル名用タイムスタンプ生成
function timeStamp(start=null){
    const now = new Date();
    let rTime;
    
    if (start){
        diff = (now - start) / 1000;
        rTime =
            String(Math.floor(diff / 3600)).padStart(2, "0") + ":" +
            String(Math.floor(diff / 60) % 60).padStart(2, "0") + ":" +
            String(Math.floor(diff) % 60).padStart(2, "0");
    } else {
        rTime =
            now.getFullYear() +
            String(now.getMonth() + 1).padStart(2, "0") +
            String(now.getDate()).padStart(2, "0") +
            String(now.getHours()).padStart(2, "0") +
            String(now.getMinutes()).padStart(2, "0") +
            String(now.getSeconds()).padStart(2, "0");
    }

    return rTime;
}

// 録画処理
function recStart(){
    const stream = video.captureStream();
    const startStamp = new Date();

    const recorder = new MediaRecorder(stream, {
        mimeType: "video/webm;codecs=vp9"
    });

    const chunks = [];

    recorder.ondataavailable = (e) => {
        if (e.data.size > 0) {
            chunks.push(e.data);
        }
    };

    recorder.onstop = () => {
        const blob = new Blob(chunks, {
            type: "video/webm"
        });

        const url = URL.createObjectURL(blob);

        const a = document.createElement("a");
        a.href = url;
        a.download = `mixch${userid}-${timeStamp()}.webm`; // 保存ファイル名
        a.click();

        URL.revokeObjectURL(url);
        
        recording.style.animation = "none"; // 録画ボタンの点滅を止める
        hamburg.style.animation = "none"; // ハンバーガーボタンを点滅させる

        // 録画停止直後の再録画禁止　ダブルクリック対策
        setTimeout(() => {
            recording.textContent = "🔘停止中";
            rectime.textContent = "";
            is_rec = false;
        }, 2000);

    };

    recorder.start();
    console.log("録画開始");
    recording.style.animation = "flicker 1s infinite"; // 録画ボタンを点滅させる
    hamburg.style.animation = "flicker 1s infinite"; // ハンバーガーを点滅させる
    is_rec = true;

    // 録画ボタンがfalseになったら録画を止める(インターバル2秒)
    let timer = setInterval(() => {
        rectime.textContent = timeStamp(startStamp);
        if (is_recBtn === false) {
            recorder.stop();
            clearInterval(timer);
            console.log("録画終了");
        }
        if (video.paused || video.ended) return;

        if (video.currentTime === lastTime) {
            freezeCount++;
        } else {
            freezeCount = 0;
        }

        lastTime = video.currentTime;

        // 20秒間進んでいなければ再接続
        if (freezeCount >= freezeRecTime) {
            console.log("映像フリーズ。録画を停止します。");
            freezeCount = 0;
            if (is_rec === true) {
                recordingBotton()
            }
        }
    }, 1000);   
}

// コメントビューアのエリア作成
const div = document.createElement("div");
div.style.position = "fixed";
div.style.top = "0px";
div.style.right = "0px";
div.style.background = "#33333300";
div.style.zIndex = "999999";
div.style.boxShadow = "0 0 10px #00000000";
div.style.width = `${cwidth}px`;
div.style.height = "200px";
div.style.display = "flex";
div.style.flexDirection = "column";
div.style.overflow = "hidden";

const box = document.createElement("div");
box.style.background = "#ffffff00";
box.style.flex = "1 1 auto";
box.style.overflowX = "hidden";
box.style.overflowY = "auto";

// バックグラウンドJSからのメッセージ受信
chrome.runtime.onMessage.addListener((message) => {
    // コメントの受信と表示処理
    if (message.action === "showComment" &&
        message.roomId == userid) {
        console.log(`${userid} 疎通-名前：${message.name} コメント： ${message.comment}`);
        const da = document.createElement("div");
        da.style.background = "#33333344";
        da.style.fontSize = "14px";
        da.style.padding = "2px";
        const us = document.createElement("span");
        us.style.color = "#c8f32b";
        us.textContent = message.name;
        const cm = document.createElement("span");
        cm.style.color = "#ffffff";
        cm.textContent = " : "+message.comment;
        da.append(us,cm);
        box.prepend(da);  
    }

    // ティッカー内容の受信と表示
    if (message.action === "showTelop" &&
            message.roomId == userid) {
        document.getElementById("ticker-text").textContent = message.telop;

    }
});

div.appendChild(box);
document.body.appendChild(div);

// ウインドウ準備完了通知
chrome.runtime.sendMessage({
    action: "playerReady",
    roomId: userid
});
