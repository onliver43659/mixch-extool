const CONFIG = {
    // ウインドウタイトル
    wintitle: "MIXCH Live Streaming Viewer",

    // 特定のイベントのライブを取得する場合
    eveblock: {
        "25546": "Aブロック",
        "25547": "Bブロック",
        "25548": "Cブロック"
    },

    //人気枠の配信を含めるか？ (true or false)
    is_toplive: true,

    // 更新間隔制限
    uplimit: 20,

    // 自動更新間隔(60秒以上)
    updatetime: 60,

    // プレイヤーウインドウのサイズ
    player: {
        width: 410,
        height: 740
    },

    // 公式チャットページウインドウのサイズ
    chat: {
        width: 300,
        height: 740
    },
    
    // 初期ボリューム 0.1 ～ 1.0
    volume: 0.35,

    // スクショプレビューの表示時間(秒) 0でプレビューなし
    sshotSec: 3,

    // スクロールスピード 流れ始まから終わるまでの時間
    tickerSec: 20,

    // フリーズ時の録画停止までの時間
    freezeRecTime: 15

};
// const eveblock = {"25546": "Aブロック","25547": "Bブロック","25548": "Cブロック"}; // STU48×TGC SETOUCHI GIRLS AUDITION 2027
// const eveblock = {"25260": "Aブロック","25501": "Bブロック","25087": "Cブロック"};