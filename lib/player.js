const video = document.getElementById("video");
const cwidth = CONFIG.player.width - 20 ?? 390;
const tickerSec = CONFIG.tickerSec ?? 15;

// URLは別途受け取る
const params = new URLSearchParams(location.search);

const src = params.get("url");
const title = params.get("title");
const userid = params.get("userid");

document.title = title || "HLS Player";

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


video.controls = false;

const volumeBox = document.getElementById("volumeBox");
const ticker = document.getElementById("ticker");
const tickerText = document.getElementById("ticker-text");
const volume = document.getElementById("volume");
const mute = document.getElementById("mute");
const comment = document.getElementById("comment");
const hamburg = document.getElementById("hamburg");
const chatWindow = document.getElementById("chatWindow");
const compoji = document.getElementById("pojition");
let is_volBox = false;

volume.addEventListener("input", () => {
    video.volume = Number(volume.value);

    if (video.volume > 0) {
        video.muted = false;
        mute.textContent = "🔊";
    }
});

tickerText.style.animation = `ticker-scroll ${tickerSec}s linear infinite`;

mute.addEventListener("click", () => {
    video.muted = !video.muted;
    mute.textContent = video.muted ? "🔇" : "🔊";
});

comment.addEventListener("click", () => {
    comment.textContent = comment.textContent == "💬" ? "🗨️" : "💬";
    div.style.display = comment.textContent == "💬" ? "flex" : "none";
});

pojition.addEventListener("click", () => {
    pojition.textContent = pojition.textContent == "⬇" ? "⬆" : "⬇";
    div.style.top = pojition.textContent == "⬇" ? "0px": "460px";
});

hamburg.addEventListener("click", () => {
    volumeBox.style.display = is_volBox ? "none" : "flex";
    ticker.style.display = is_volBox ? "flex" : "none";
    is_volBox = is_volBox ? false : true;
});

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

    // ファイル名用タイムスタンプ生成
    const now = new Date();
    const timestamp =
        now.getFullYear() +
        String(now.getMonth() + 1).padStart(2, "0") +
        String(now.getDate()).padStart(2, "0") +
        String(now.getHours()).padStart(2, "0") +
        String(now.getMinutes()).padStart(2, "0") +
        String(now.getSeconds()).padStart(2, "0");
        
    // 保存
    const a = document.createElement("a");
    a.href = canvas.toDataURL("image/png");
    a.download = `mixch${userid}-${timestamp}.png`;
    a.click();
});

const div = document.createElement("div");
div.style.position = "fixed";
div.style.top = "0px";
div.style.left = "5px";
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
    // console.log("疎通確認player"+userid+":"+message.roomId);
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
        // console.log("player.js",message.telop);
        document.getElementById("ticker-text").textContent = message.telop;

    }
});

div.appendChild(box);
document.body.appendChild(div);

chrome.runtime.sendMessage({
    action: "playerReady",
    roomId: userid
});
