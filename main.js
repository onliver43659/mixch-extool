const wintitle = CONFIG.wintitle ? CONFIG.wintitle : "MIXCH Live Streaming Viewer" ;
const eveblock = CONFIG.eveblock ? CONFIG.eveblock : {};
const is_toplive = CONFIG.is_toplive ?? true;
const uplimit = CONFIG.uplimit ?? 20;
const updatetime = Math.max(CONFIG.updatetime ?? 60, 60);
let autoupdate = false;
const ws = {};
const telop_log = {};
const real_viewers = {};


// -----------------ファンクション----------------------

// ボタン共通
function cBotton(txt="ボタン",tpj=20,rpj=20,siz=14,bpj="fixed",scl="black",bld="normal"){
    const btn = document.createElement("button");
    btn.textContent = txt;
    btn.style.color = scl;
    btn.style.display = "inline-block";
    btn.style.fontWeight = bld;
    btn.style.fontSize = `${siz}px`;
    btn.style.position = bpj;
    btn.style.top = `${tpj}px`;
    btn.style.right = `${rpj}px`;
    btn.style.zIndex = "9999";
    return btn;
}

// DIVボックス共通
function infoBox(tit,box,tpj="10px",lpj="10px"){
    let isDragging = false;
    let offsetX = 0;
    let offsetY = 0;

    const div = document.createElement("div");
    div.style.position = "fixed";
    div.style.top = tpj;
    div.style.left = lpj;
    div.style.background = "#ffffffcc";
    div.style.zIndex = "999999";
    div.style.boxShadow = "0 0 10px #00000000";
    div.style.minWidth = "700px";
    div.style.minHeight = "100px";
    div.style.height = "550px";
    div.style.display = "flex";
    div.style.flexDirection = "column";
    div.style.resize = "vertical";
    div.style.overflow = "hidden";

    const header = document.createElement("div");
    header.id = "header";
    header.textContent = tit;
    header.style.fontSize = "14px";
    header.style.background = "#444444cc";
    header.style.color = "white";
    header.style.padding = "8px";
    header.style.cursor = "move";
    header.style.position = "relative";
    header.style.flex = "0 0 auto";

    const btn1 = document.createElement("button");
    btn1.textContent = "✖️";
    btn1.style.position = "absolute";
    btn1.style.top = "5px";
    btn1.style.right = "5px";
    btn1.style.fontSize = "16px";
    btn1.style.zIndex = "9999999";

    header.appendChild(btn1);
    div.appendChild(header);

    btn1.onclick = () => {
        div.remove();
        autoupdate = false;
    }

    div.appendChild(box);
    document.body.appendChild(div);

    header.addEventListener("mousedown", (e) => {
    isDragging = true;
    offsetX = e.clientX - div.offsetLeft;
    offsetY = e.clientY - div.offsetTop;
    });

    document.addEventListener("mousemove", (e) => {
    if (!isDragging) return;
    div.style.left = (e.clientX - offsetX) + "px";
    div.style.top = (e.clientY - offsetY) + "px";
    });

    document.addEventListener("mouseup", () => {
    isDragging = false;
    });
}

// 配信一覧作成
async function liveInfo(){

    let timestamp = Date.now();

    const box = document.createElement("div");
    box.style.background = "#ffffff00";
    box.style.flex = "1 1 auto";
    box.style.overflowY = "auto";

    const btn1 = cBotton("🔄更新",5,60,16,"absolute","white");

    btn1.onclick = async () => {
        const seconds = Math.floor((Date.now() - timestamp) / 1000);
        if (seconds < uplimit) {
            alert(`${uplimit-seconds}秒経過後に更新してださい！`);
            return;
        }
        grd.remove();
        grd = await liveGet(eveblock);
        box.appendChild(grd);
        timestamp = Date.now();
    }

    const btn2 = cBotton("自動更新OFF",5,180,16,"absolute","white");

    btn2.onclick = () => {
        autoupdate = autoupdate ? false : true ;
        btn2.textContent = autoupdate ? `自動更新ON(${updatetime}秒)` : "自動更新OFF" ;
    }

    const btn3 = cBotton("配信を見る",5,320,16,"absolute","white");

    btn3.onclick = async () => {
        await playStart();
    }

    // 自動更新
    setInterval( async () => {
        if (autoupdate) {
            grd.remove();
            grd = await liveGet(eveblock);
            box.appendChild(grd);
            timestamp = Date.now();
        }
    }, updatetime * 1000);

    infoBox(wintitle,box);
    let grd = await liveGet(eveblock);
    box.append(btn1, btn2, btn3, grd);
    // box.appendChild(btn1);
    // box.appendChild(btn2);
    // box.appendChild(btn3);
    // box.appendChild(grd);
    btn3.style.display = location.href.includes("mixch.tv/u/") ? "inline-block" : "none"; // 個人プロフィールなら表示させる処理

}

// 各配信アカウント作成
async function liveGet(eveblock){
    let result_ = [];
    let btn = {};
    let btn1 = {};
    let url;
    let response;
    let data;
    const non_img = "https://d2uqarpmf42qy0.cloudfront.net/torte_web/_next/static/media/mysteryman.3cfvcg-g_m6tk.png";

    for (const b of Object.keys(eveblock)){
        url = `/api-web/lives/event/${b}` ;
        response = await fetch(url);
        data = await response.json();

        for (const ele_i of data.lives) {
            result_.push([ele_i.user_id,ele_i.name,ele_i.title,ele_i.score,ele_i.viewer,ele_i.comments,eveblock[b],ele_i.kind,ele_i.profile_image_url]);
        }
    }

    if (is_toplive){
        url = `/api-web/home` ;
        response = await fetch(url);
        data = await response.json();
        for (const ele_i of data.lives) {
            if (!result_.some(arr => arr[0] === ele_i.id) && ele_i.category_id === 15){
                ele_i.profile_image_url = ele_i.profile_image_url == "" ? non_img : ele_i.profile_image_url ;
                result_.push([ele_i.id,ele_i.name,ele_i.title,ele_i.displayPoint,ele_i.viewer,ele_i.comments,"HOME",ele_i.kind,ele_i.profile_image_url]);
            }
        }
    }

    if (result_.length > 0){
        const result = [];
        const grd = document.createElement("div");
        grd.classList.add("gridstu");
        for (const i of result_){
            const dv = document.createElement("div");
            dv.width = "300";

            const img = document.createElement("img");
            img.src = i[8];

            const a = document.createElement("a");
            a.href = `https://mixch.tv/u/${i[0]}`;
            a.target = "blank";
            a.text = i[1];

            const spn = document.createElement("span");
            spn.textContent = i[2];

            const spn2 = document.createElement("span");
            spn2.textContent = `⚡${i[3]} : 視聴者: ${i[4]} : コメント: ${i[5]}`;

            const spn3 = document.createElement("span");
            spn3.textContent = i[6]+(i[7] == 1 ? "【ラジオ配信】" : "");

            btn[i[0]] = document.createElement("button");
            btn[i[0]].appendChild(img);

            btn[i[0]].onclick = async () => {
                await playStart(i[0]);
            }
            
            for (const el of [btn[i[0]],a,spn,spn3,spn2]){
                dv.appendChild(el);
                dv.appendChild(document.createElement("br"));
            }
            grd.appendChild(dv);
        }
        return grd;
    } else {
        const msg = document.createElement("span");
        msg.textContent = "現在配信者はいません";
        return msg;
    }
}

// プレイヤー起動準備(サムネボタンの作成)
async function playStart(userid=null) {
    if (!userid && location.href.includes("mixch.tv/u/")) {
        const match = location.href.match(/mixch\.tv\/u\/(\d+)/);

        if (match) {
            userid = match[1];
            console.log(userid);
        }
    }

    if (!userid) {
        return;
    }

    url = `https://mixch.tv/api-web/users/${userid}/live` ;
    response = await fetch(url);
    jsn = await response.json();
    
    if (jsn.liveInfo && Object.hasOwn(jsn.liveInfo, "hls")) {
        openPlayer(jsn.liveInfo.hls,`${jsn.liveInfo.name} - ${jsn.liveInfo.title}`,userid);

    }    
}


// プレイヤー起動(サムネを押されたとき)
function openPlayer(url,tit="HLS Player",usr=0) {
    const playerUrl = chrome.runtime.getURL("player.html") +
        "?url=" + encodeURIComponent(url);

    chrome.runtime.sendMessage({
        action: "openPlayer",
        url: playerUrl,
        title: tit,
        userid: usr
    });

    if (ws[usr] &&
        ws[usr].readyState !== WebSocket.CLOSED) {
        return;
    }

    wssStart(usr);

}

// コメント欄のタイムスタンプ
function timestamp(ep){
    const date = new Date(ep * 1000);
    const time =
        String(date.getHours()).padStart(2, "0") + ":" +
        String(date.getMinutes()).padStart(2, "0");
    return `(${time})`;
}

// wss接続
function wssStart(usr){
    const wurl = `wss://chat.mixch.tv/torte/room/${usr}`;

    ws[usr] = new WebSocket(wurl);

    ws[usr].onopen = () => {
        console.log("接続成功");
    };

    ws[usr].onmessage = (event) => {
        const data = JSON.parse(event.data);
        if (data.kind === 0){
            chrome.runtime.sendMessage({
                action: "newComment",
                roomId: usr,
                name: data.name,
                comment: data.body+timestamp(data.created)
            });
        }
        if (data.kind === 42) {
            chrome.runtime.sendMessage({
                action: "newComment",
                roomId: usr,
                name: data.name,
                comment: `『${data.body+timestamp(data.created)}』`
            });
        }

        if (data.kind === 13) {
            real_viewers[usr] = data.viewers.length;
        }

        if (data.kind === 10) {
            const d = data.elapsed ?? 1;

            const h = Math.floor(d / 3600);
            const m = Math.floor(d / 60) % 60;
            const s = Math.floor(d) % 60;

            const elapsed = [h, m, s]
                .map(v => String(v).padStart(2, "0"))
                .join(":");

            const telop_str = `${data.title ?? ""} ⚡${data.display_point ?? ""} 
                イベント:${data.event_rank ?? "-"}位 ${data.event_point ?? "-"}pt 
                ファン:${data.fans ?? "？"}人 コメント数:${data.message ?? "？"} 
                視聴者:${real_viewers[usr] ?? "？"}人(同接ﾕｰｻﾞｰ)-累計${data.viewer ?? "？"}人 
                経過時間:${elapsed}`;
            if (telop_log.usr != telop_str) {
                chrome.runtime.sendMessage({
                    action: "newTelop",
                    roomId: usr,
                    telop: telop_str
                });
                telop_log[usr] = telop_str;
            }
        }
    };
}

// WSS関連指示受信
chrome.runtime.onMessage.addListener((message) => {
    // プレイヤーウインドウが閉じられたとき切断
    if (message.action === "closeWSS") {
        const userid = message.userid;
        console.log("切断前：",userid, message.userid);

        if (ws[userid]) {
            ws[userid].close();
            delete ws[userid];

            console.log(userid, "WSS切断");
        }
    }
    // プレイヤーウインドウが起動しているのにメッセージが飛んでこないとき再接続
    if (message.action === "checkWSS") {
        const userid = message.userid;
        if (ws[userid]){
            console.log(userid,ws[userid].readyState);
        }
        if (ws[userid] && ws[userid].readyState !== 1){
            if (ws[userid] &&
                ws[userid].readyState !== WebSocket.CLOSED) {
                return;
            }
            console.log("再接続",userid,ws[userid].readyState);
            wssStart(userid);
        }
        
     }

     // プレイヤーウインドウが閉じられているのにメッセージが飛んでくるときは再切断
     if (message.action === "killWSS") {
        const userid = message.userid;
        if (ws[userid]) {
            ws[userid].close();
            console.log("WSS再切断",userid,ws[userid].readyState);
            delete ws[userid];
            
        }
     }

});

// ボタンの表示非表示
function is_bottonHidden (btn) {
    const is_chat = location.href.includes("/live/chat");
    const is_noscript = location.hash === "#0";
    const is_profile = location.href.includes("mixch.tv/u/");

    btn[0].style.display = !is_chat && !is_noscript ? "" : "none";
    btn[1].style.display = is_profile && !is_chat && !is_noscript
        ? "inline-block"
        : "none";
}
// -------------ファンクション ここまで---------------
const style = document.createElement("style");

style.textContent = `
    .gridstu {
        display: grid;
        grid-template-columns: repeat(4, 1fr);
        gap: 5px;
    }

    .gridstu div {
        border: 1px solid #ccc;
        padding: 10px;
    }
`;

document.head.appendChild(style);

const btn = [];

btn[0] = cBotton("配信中一覧",50,120,18);

btn[0].onclick = () => {
    liveInfo();
};

btn[1] = cBotton("配信を観る",50,320,18);

btn[1].onclick = async () => {
    await playStart();
}

for (const b of btn) {
    document.body.appendChild(b);
}
is_bottonHidden(btn,["","inline-block"]); // ボタンの表示非表示
