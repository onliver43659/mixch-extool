importScripts("config.js");
const playerWindows = {};
let playerReady = {};

chrome.runtime.onMessage.addListener((message, sender) => {

    if (message.action === "openPlayer") {
        const playerUrl = new URL(message.url);
        playerUrl.searchParams.set("title", message.title);
        playerUrl.searchParams.set("userid", message.userid);

        // 既に同じuseridのプレイヤーが開いているか確認
        const exists = Object.values(playerWindows)
            .some(player => player.userid == message.userid);

        if (exists) {
            return;
        }

        chrome.windows.create({
            url: playerUrl.href,
            type: "popup",
            width: CONFIG.player.width ? CONFIG.player.width : 410,
            height: CONFIG.player.height ? CONFIG.player.height : 740
        }, (win) => {
            // ウィンドウIDをキーにしてユーザーIDを保存
            playerWindows[win.id] = {
                userid: message.userid,
                tabId: sender.tab?.id
            };
        });
    }

    // player.jsの起動信号を受信しplayer.jsへの送信待機状態を解除する
    if (message.action === "playerReady") {
        playerReady[message.roomId] = true;
    }

    // player.jsからの指示で公式コメントページを開く
    if (message.action === "openChat") {
        chrome.windows.create({
            url: message.url,
            type: "popup",
            width: CONFIG.chat.width ? CONFIG.chat.width : 410,
            height: CONFIG.chat.height ? CONFIG.chat.height : 740
        });
    }

    // コメント中継
    if (message.action === "newComment" && playerReady[message.roomId]) {
        // console.log(message.action+"::"+message.name+":"+message.comment);
        chrome.runtime.sendMessage({
            action: "showComment",
            roomId: message.roomId,
            name: message.name,
            comment: message.comment
        }).catch(() => {
            // 受信先が存在しない場合は何もしない
            if (sender.tab.id){
                killWss(sender.tab.id,message.roomId);
            }
        });
    }

    // テロップ処理中継
    if (message.action === "newTelop" && playerReady[message.roomId]) {
        // console.log("background.js",message.telop);
        chrome.runtime.sendMessage({
            action: "showTelop",
            roomId: message.roomId,
            telop: message.telop
        }).catch(() => {
            // 受信先が存在しない場合は何もしない
            if (sender.tab.id){
                killWss(sender.tab.id,message.roomId);
            }
        });
    }
});

function killWss(tabid,usrid){
    chrome.tabs.sendMessage(tabid, {
        action: "killWSS",
        userid: usrid
    }).catch(() => {
            // 受信先が存在しない場合は何もしない
    });
}

// ウィンドウが閉じられたとき
chrome.windows.onRemoved.addListener((windowId) => {
    console.log(windowId+"が閉じられた");
    
    const player = playerWindows[windowId];
    if (!player) return;
    playerReady[player.userid] = false;

    // 対応するユーザーIDのWSSを切断するよう通知
    chrome.tabs.sendMessage(player.tabId, {
        action: "closeWSS",
        userid: player.userid
    }).catch(() => {
            // 受信先が存在しない場合は何もしない
    });

    // 対応表から削除
    delete playerWindows[windowId];
});

setInterval(() => {

    for (const ply of Object.values(playerWindows)) {
        chrome.tabs.sendMessage(ply.tabId, {
            action: "checkWSS",
            userid: ply.userid
        }).catch(() => {
            // 受信先が存在しない場合は何もしない
        });
    }

}, 30000);