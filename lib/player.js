const video = document.getElementById("video");
const cwidth = CONFIG.player.width - 20 ?? 390;
const tickerSec = CONFIG.tickerSec ?? 15;

// URLは別途受け取る
const params = new URLSearchParams(location.search);

// urlパラメータの読み込み
const src = params.get("url");
const title = params.get("title");
const userid = params.get("userid");

document.title = title || "HLS Player";

// ストリーミングへ接続or監視
if (Hls.isSupported()) {
    const hls = new Hls();

    hls.loadSource(src);
    hls.attachMedia(video);

    // エラー監視
    hls.on(Hls.Events.ERROR, (event, data) => {
        if (!data.fatal) return;

        if (data.type === Hls.ErrorTypes.NETWORK_ERROR) {
            hls.startLoad();

        } else if (data.type === Hls.ErrorTypes.MEDIA_ERROR) {
            hls.recoverMediaError();

        } else {
            hls.destroy();
        }
    });

} else if (video.canPlayType("application/vnd.apple.mpegurl")) {
    video.src = src;
}

// 標準のビデオコントロールを使用しない
video.controls = false;

// 要素の読み込み
const volumeBox = document.getElementById("volumeBox");
const ticker = document.getElementById("ticker");
const recBox = document.getElementById("recBox");
const transpose = document.getElementById("transpose");
const tickerText = document.getElementById("ticker-text");
const recording = document.getElementById("recording");
const volume = document.getElementById("volume");
const mute = document.getElementById("mute");
const comment = document.getElementById("comment");
const hamburg = document.getElementById("hamburg");
const chatWindow = document.getElementById("chatWindow");
const compoji = document.getElementById("pojition");
// let is_volBox = false;
let is_vertical = false;
let menuMode = 1;
let is_recBtn = false;
let is_rec = false;
volume.value = Math.max(0, Math.min(1, CONFIG.volume));
video.volume = Number(volume.value);

// ボリューム変更
volume.addEventListener("input", () => {
    video.volume = Number(volume.value);

    if (video.volume > 0) {
        video.muted = false;
        mute.textContent = "🔊";
    }

});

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

// transpose切替
transpose.addEventListener("click", () => {
    is_vertical = !is_vertical;

    transpose.textContent = is_vertical ? "▯" : "▭";

    if (is_vertical) {
        window.resizeTo(CONFIG.player.height - 24, CONFIG.player.width + 24);
        video.style.transform = "none";
        video.style.width = "100%";
        video.style.height = "auto";
    } else {
        window.resizeTo(CONFIG.player.width, CONFIG.player.height);
        video.style.transform = "";
        video.style.width = "100vh";
        video.style.height = "100vw";
    }
});

// レコーディング切替
recording.addEventListener("click", () => {
    // 録画停止直後の再録画禁止
    if (is_recBtn === false && is_rec) {
        return
    }

    is_recBtn = !is_recBtn;

    recording.textContent = is_recBtn ? "🔴録画中" : "✖録画禁止";
    
    if (is_recBtn){
        recStart()
    }
});

// コメント欄の表示非表示
comment.addEventListener("click", () => {
    comment.textContent = comment.textContent == "💬" ? "🗨️" : "💬";
    div.style.display = comment.textContent == "💬" ? "flex" : "none";
});

// コメント欄の位置変更
pojition.addEventListener("click", () => {
    pojition.textContent = pojition.textContent == "⬇" ? "⬆" : "⬇";
    div.style.top = pojition.textContent == "⬇" ? "0px": "460px";
});

// ハンバーグメニュー切り替え
hamburg.addEventListener("click", () => {
    menuMode = (menuMode + 1) % 4;

    ticker.style.display = menuMode === 1 ? "flex" : "none";
    volumeBox.style.display = menuMode === 2 ? "flex" : "none";
    recBox.style.display = menuMode === 3 ? "flex" : "none";
});


// 公式チャットウインドウ
chatWindow.addEventListener("click", () => {
    chrome.runtime.sendMessage({
        action: "openChat",
        url: `https://mixch.tv/u/${userid}/live/chat`,
    });
});

// スクリーンショット
document.getElementById("screenshot").addEventListener("click", () => {
    const canvas = document.createElement("canvas");

    // ビデオのサイズ
    const w = video.videoWidth;
    const h = video.videoHeight;

    // 回転後のサイズ
    canvas.width = h;
    canvas.height = w;
    const ctx = canvas.getContext("2d");

    // 中心を移動して90度回転
    ctx.translate(h / 2, w / 2);
    ctx.rotate(Math.PI / 2);

    // イメージ描画
    ctx.drawImage(video, -w / 2, -h / 2, w, h);


        
    // 保存
    const a = document.createElement("a");
    a.href = canvas.toDataURL("image/png");
    a.download = `mixch${userid}-${timeStamp()}.png`;
    a.click();

    // プレビュー
    const view = document.createElement("img");
    view.src = canvas.toDataURL("image/png");
    view.style.width = "92%";
    view.style.height = "auto";
    view.style.position = "fixed";
    view.style.zIndex = "9999999";//1
    document.body.appendChild(view);

    setTimeout(() => {
        view.remove();
        a.remove();
    }, 3000);


});

function timeStamp(){
    // ファイル名用タイムスタンプ生成
    const now = new Date();
    const timestamp =
        now.getFullYear() +
        String(now.getMonth() + 1).padStart(2, "0") +
        String(now.getDate()).padStart(2, "0") +
        String(now.getHours()).padStart(2, "0") +
        String(now.getMinutes()).padStart(2, "0") +
        String(now.getSeconds()).padStart(2, "0");
    return timestamp;
}

function recStart(){

    const stream = video.captureStream();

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
        a.download = `mixch${userid}-${timeStamp()}.webm`;
        a.click();

        URL.revokeObjectURL(url);
            recording.style.animation = "none";

        // 録画停止直後の再録画禁止　ダブルクリック対策
        setTimeout(() => {
            recording.textContent = "🔘停止中";
            is_rec = false;
        }, 2000);

    };

    recorder.start();
    recording.style.animation = "flicker 1s infinite";
    is_rec = true;

    // 
    let timer = setInterval(() => {
        if (is_recBtn === false) {
            recorder.stop();
            clearInterval(timer);
            console.log("録画終了");
        }
    }, 1000);   
}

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

chrome.runtime.onMessage.addListener((message) => {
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
