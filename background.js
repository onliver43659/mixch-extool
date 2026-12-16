importScripts("config.js"); // コンフィグのインポート
const playerWindows = {}; // ウインドウ起動管理
let playerReady = {}; // ウインドウ準備フラグ管理

// メッセージ受信
chrome.runtime.onMessage.addListener((message, sender) => {
    if (message.action === "openPlayer") {
        // プレイヤーURL生成
        const playerUrl = new URL(message.url);
        playerUrl.searchParams.set("title", message.title);
        playerUrl.searchParams.set("userid", message.userid);

        // 既に同じuseridのプレイヤーが開いているか確認
        const exists = Object.values(playerWindows)
            .some(player => player.userid == message.userid);

        if (exists) {
            return;
        }

        // 別ウインドウ生成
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

    // player.jsからの指示で公式プロフィールを開く
    if (message.action === "profileOpen") {
        chrome.windows.create({
            url: `${message.url}#0`,
            type: "normal",
        });
    }

    // コメント中継
    if (message.action === "newComment" && playerReady[message.roomId]) {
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
        chrome.runtime.sendMessage({
            action: "showTelop",
            roomId: message.roomId,
            telop: message.telop
        }).catch(() => {
            // 受信先が存在しない場合の処理
            if (sender.tab.id){
                killWss(sender.tab.id,message.roomId);
            }
        });
    }
});

// ウインドウが閉じられているのにメッセージが飛んでくるときはWSSを再切断する
function killWss(tabid,usrid){
    chrome.tabs.sendMessage(tabid, {
        action: "killWSS",
        userid: usrid
    }).catch(() => {
         // 受信先が存在しない場合の処理
    });
}

// ウィンドウが閉じられたとき
chrome.windows.onRemoved.addListener((windowId) => {
    console.log(windowId+"が閉じられた");
    
    const player = playerWindows[windowId];
    if (!player) return;

    // ウインドウ準備完了フラグリセット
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

// ウインドウが存在するのにメッセージが飛んでこないときはWSSを再接続する指示を出す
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