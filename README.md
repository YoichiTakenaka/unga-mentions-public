# 国連演説マップ · UN Speech Map

[国連総会の一般討論](https://gadebate.un.org/)で、各国の代表はどの国・地域に何回言及したか。1946～2026年の英語テキスト11,320件を集計し、発言国から相手国に矢印を引く静的ウェブアプリです。国連の公式サービスではありません。

Explore country mentions in 11,320 UN General Debate speeches from 1946 to 2026. Open `index.html` in a recent browser and choose **English** or **日本語**. No build or API key is required. Drag the map or globe to rotate, select a country, then click it again to cycle through Outgoing, Incoming and Difference. Hover over an arrow to see counts. Click for annual totals by direction and links to external sources. The map opens in **Difference** mode with all years selected.

In **Difference**, line width reflects the sum of outgoing and incoming mentions. An orange arrow points out from the selected country when it makes more mentions. A blue arrow points in when it receives more. A larger two-way total makes the land darker, while a larger absolute gap makes the arrow darker. Equal counts appear as gray lines without arrowheads. The all-years comparison subtracts cumulative counts. Click any connection to see mentions in both directions.

The map initially selects the visitor’s estimated country and centers on its capital or administrative center. Use `?country=JPN` or `?country=JP` to open Japan directly. Local copies and private previews use the browser time zone. On `*.github.io` only, Auto also contacts [Country.is](https://country.is/) for an IP-based country estimate. The map does not request GPS permission or store IP addresses. If the estimate fails, Tuvalu is selected and the Atlantic is centered. Open with `?lang=en&view=globe&center=atlantic` for a fixed starting view with no location lookup.

Outgoing shades countries orange by mentions made and Incoming shades countries blue by mentions received. In Difference, countries use the same directional colors as the lines. Ties are gray. Shading is logarithmic relative to the maximum in each view. The selected country is navy with an orange pin.

The CSV download combines both directions, their total, net and absolute difference, and both source types by year and counterpart. Every mode exports the same 1946–2026 series for the selected country. An unavailable speech contributes zero observed mentions and its source is `missing`.

## 収録内容と動作確認

This release contains aggregate counts and external source links. It does not include speech texts.

地図・一覧・CSVには、年ごとの国と国の間の言及回数を収録しています。演説本文は同梱していません。内容を確認する場合は、一覧の出典リンクから外部の資料を開けます。

- 確認するには、ZIPを展開して `index.html` を開いてください。GitHub Pages を有効にすると、リポジトリが非公開でもサイトを誰でも閲覧できる場合があります。

## URLで国を指定する

`country` を付けるとアクセス元にかかわらず、指定国を選んで開けます。英字の大文字と小文字は区別しません。2文字の国コードまたは国の選択画面の3文字のコードを使います。無効な指定は自動判定に戻ります。

| URLの末尾 | 初期表示 |
| --- | --- |
| `?country=JPN` または `?country=JP` | 日本を選択、東京が中心、全期間の差分 |
| `?country=TUV&mode=diff&year=2000` | ツバルを選択、2000年の差分 |
| `?country=USA&lang=en&view=globe` | アメリカを選択、英語の地球儀 |
| `?country=JPN&center=atlantic` | 日本を選択、大西洋が中心 |

`country` は集計対象、`center` は地図の中心です。中心を省略すると指定国の首都または行政中心地を使います。旧国家の場合は代表点を使います。指定した国は後から画面上で変更できます。

## 中心位置とプライバシー

国の指定がなければ、アクセス元と推定した国を選択し、その首都または行政中心地を中央に表示します。集計対象の国は独立して選べます。地図上部の地名から、大西洋、太平洋、選択した国、197の首都・行政中心地に移動できます。選択国が見えないときは地図上のボタンで中央に戻せます。

- `*.github.io` 上の「自動」では、ブラウザから [Country.is](https://country.is/) に接続し、接続元IPによる推定国を取得します。外部サービスには接続元IPが伝わります。アプリは応答の国コードだけを利用し、IPアドレスを保存しません。GPSやブラウザの位置情報は要求しません。
- 手元のHTML、非公開プレビュー、独自ドメインや通信エラー時は、端末のタイムゾーンを使います。判定できないときはツバルを選択し、大西洋を中央にします。VPNや端末の設定によっては実際の国と異なります。
- 有効な `country` を指定した場合は初回のIP判定を省略します。URLの末尾に `?lang=en` または `?lang=ja` を付けると、表示言語を指定できます。`?view=globe` は地球儀表示です。`?center=atlantic`、`?center=pacific`、`?center=selected`、`?center=JP` のように中心を明示すれば初回のIP判定を省略します。2文字の国コードを指定できます。例として `?lang=en&view=globe&center=TV` はフナフティを中心にした英語の地球儀です。
- `assets/centers.js` は Natural Earth の都市データに個別の修正を加えた代表点と、IANA のタイムゾーン対応表を収録しています。首都が複数ある場合等は代表的な1点を選んでいます。

## 地図を開く

ビルド、サーバー側の処理、API キーは不要です。すべての描画ライブラリ、地図、国旗、件数は同梱しています。手元では `index.html` をブラウザで開くか、ルートで `python -m http.server 8000` を実行して `http://localhost:8000/` にアクセスします。手元のファイルと非公開プレビューでは、資料リンクを開くときだけ外部に接続します。

- 右上で日本語と英語を切り替えます。初回はブラウザの優先言語が日本語なら日本語、それ以外は英語です。手動で選んだ言語は、ブラウザの保存設定が許す場合に記憶します。
- 初期表示は全期間（1946～2026年）の「差分」です。地図上の国を選ぶか、国名欄から日本語・英語・国コードで検索します。小さな島国や旧国家も検索できます。
- 地図上で同じ国やオレンジの印、選択中の国名ラベルをもう一度押すと向きが切り替わります。選んだ年・全期間・地図の拡大率を維持します。地図の上にある「言及した」「言及された」「差分」でも切り替えられます。
- 「言及した」は選択国から相手国へ、「言及された」は選択国の名前を出した演説国から選択国へ矢印が伸びます。「言及した」で演説が未収録の国・地域を新しく選んだときは「言及された」に切り替わります。
- 選択した方向で全件表示します。件数の下限や上位何か国という表示制限はありません。マウスを相手国や一覧に重ねると、その関係を強調します。
- 矢印にカーソルを合わせると、選択期間の回数が表示されます。矢印や順位表の国名を押すと、年・演説国・言及先ごとの集計と出典が開きます。
- 「言及一覧」では全相手国を表示します。例えば2000年のツバルへの言及は114回あり、うち3回がオーストラリアからです。オーストラリアの分は1行にまとめて3回と表示します。
- 1ページ20行まで表示します。全期間を選んだ場合は、一覧から年を絞れます。
- モルワイデ図法（平面）と正射図法（地球儀）を切り替えられます。ドラッグ、スワイプまたは地図にフォーカスして矢印キーで回転します。ホイール、ボタン、ピンチで拡大縮小します。地球儀の裏側は表示されず、表側から裏側に向かう線や逆向きの線は地球の縁で切れます。集計と一覧には裏側の国も含みます。矢印は国の代表点を結ぶ図示用の曲線です。
- 年表をクリック・ドラッグして移動します。再生は選択年から始まります。最終年または全期間のときは「言及した」は最初の演説収録年、「言及された」は最初に言及された年から始まります。0.5倍、1倍、2倍の切り替えが可能です。キーボードは年表にフォーカスして左右キーを使います。
- 「全期間」は収録された年をすべて足します。棒グラフは選択した向きでの年ごとの合計です。「言及された」では選択国自身の演説の有無にかかわらず、その年に収録された全演説を調べます。下端の薄い灰色は未収録です。
- 選択中の年または全期間の中で、矢印の線幅は言及回数に正比例します。縮尺は各画面で変わるため、異なる年の比較には回数を使います。

## 国の色と濃さ

- 「言及した」では言及先がオレンジ、「言及された」では演説国が青です。「差分」は選択国からの言及が多ければオレンジ、被言及が多ければ青、同数なら灰色です。選択国は紺色とオレンジの丸で示します。
- 国の塗りと島嶼国の点の濃さには、表示中の言及回数を使います。「差分」では双方向の合計を使います。少数の言及も見分けやすいように、回数 n と画面内の最大回数 N から log(1＋n) / log(1＋N) で濃さを決めます。年や選択国が変わると尺度も変わります。

## 差分

- 相手国ごとに、選択国からの言及回数を A、相手国からの被言及回数を B とします。太さ、順位、年表は合計 A＋B を使います。線の太さはその表示の最大合計を基準に、合計に正比例します。
- 差 A−B が正なら選択国から相手国へオレンジの矢印、負なら逆向きの青い矢印、同数なら矢印のない灰色の線です。両方0の組み合わせは描きません。矢印の濃さは差の絶対値を d、表示中の最大絶対値を M として log(1＋d) / log(1＋M) で調整します。全期間では方向別に全年度を合計してから差を求めます。
- 例えばツバルを選んだときのオーストラリアは全期間で言及11回・被言及7回なので、合計18回分の太さ、差＋4のオレンジでツバルからオーストラリアに向かいます。
- 差分では双方向を一覧に表示し、方向や年で絞れます。片方の演説しか集計できない場合も、確認できた言及をすべて数えています。
- URL 末尾の `?mode=out` で「言及した」、`?mode=in` で「言及された」を開けます。`mode` を省略するか `diff` を指定すると「差分」になります。`?year=2000` で年を指定できます。

## 資料

| 演説年 | 件数 | 使用したテキスト |
| --- | ---: | --- |
| 1946～2025 | 11,127 | Jankin, Slava, Alexander Baturo and Niheer Dasandi. *United Nations General Debate Corpus 1946–2025*. Harvard Dataverse, V14, [DOI 10.7910/DVN/0TJX8Y](https://doi.org/10.7910/DVN/0TJX8Y), CC0。全11,141件のうちEU名義14件を除外。 |
| 2026 | 124 | 国連ウェブサイトに掲載された代表団の英文原稿からテキストを抽出。 |
| 2026 | 69 | 英文原稿がない場合や抽出が難しい場合に、国連ウェブサイトの自動文字起こしの英語版を使用。国連の公式逐語記録ではありません。 |

1946～2025年のTXTは[公開コピー](https://github.com/sayedjm/INFOMTALC_Transformers_Research/tree/4a809d525b1a51e627db498fa74325e0ca97dc06/data/speaker-data/UNGDC_1946-2025/TXT)を利用しました。第81会期の193件の出典と形式は [tools/sources.csv](tools/sources.csv) に列挙しています。いずれも一般討論の各国代表演説を対象とします。首脳以外の外相や国連大使、パレスチナ、聖座の演説も含みます。国連事務総長や総会議長の開閉会挨拶、答弁権行使は対象外です。2026年は暫定値です。未収録の国・年には発言がなかったとは限りません。各出典の利用条件はリンク先でご確認ください。

## 集計方法

[国・地域名](tools/countries.json)と[別名・例外](tools/aliases.json)を用い、英語の文字列を単語単位で照合しました。アクセントや句読点などを正規化し、重複した候補は最長一致を優先します。自国名は除外し、反復はその都度数えます。South Sudan が Sudan にも加算されることはありません。米国の略号 US と代名詞 us は区別し、US dollars のような表記は除外します。単独の Korea、国籍形容詞、首都名、暗示的な言及は原則対象外です。Taiwan Strait、Jordan River など一部の地理名称も除外します。例えば[2026年のツバル原稿](https://gadebate.un.org/sites/default/files/gastatements/81/tv_en.pdf)では Taiwan のうち Taiwan Strait を除いた4回と Cuba 2回を数えます。

- 図上の国境と国旗は主に現代のものです。旧国家に現代の国旗を付けず、略号で示す場合があります。ソ連（1991年までのロシア欄）、東ドイツ、チェコスロバキア、ユーゴスラビア、セルビア・モンテネグロ、南イエメンは別の集計単位です。中国などは元コーパスの代表権・国コードを基本的に継承します。一部の旧称は後継国と統合します。国際的な承認や領有権の判断を示すものではありません。
- 旧国名や同形の人名・地名、複数の国家を指し得る呼称、敬称や司会者の紹介、OCR、翻訳、自動文字起こしには誤検出・見落としの可能性があります。例えば Congo 単独はコンゴ共和国に寄せています。 配布資料に記載された住所中の国名も数える場合があります。例えば2026年のラトビアの資料には、連絡先欄に米国の表記があります。
- あくまで名前の出現回数です。演説の長さや収録本数は補正していません。友好・敵対、言及の理由や賛否は判定していません。研究発表には重要な箇所の原文との照合を推奨します。

## 選択国のCSV

「CSVを保存」はどの表示モードでも同じ形式です。選択した年にかかわらず、全年度（1946～2026年）を1ファイルにまとめます。日本の例では `UN-mentions-bilateral-JPN-1946-2026.csv` です。表示言語に合わせて国名が変わります。

| 列 | 内容 |
| --- | --- |
| `year` | 演説年 |
| `selected`、`selected_ja` または `selected_en` | 選択国のコードと国名 |
| `peer`、`peer_ja` または `peer_en` | 相手国のコードと国名 |
| `outgoing`、`incoming` | 選択国から相手国への言及回数、相手国からの被言及回数 |
| `total`、`net`、`absolute_difference` | 合計、言及から被言及を引いた差、差の絶対値 |
| `selected_source`、`peer_source` | 選択国と相手国の演説の出典区分 |

年と相手国の組み合わせごとに、どちらかの方向で言及があった場合に1行を出力します。どの相手国とも言及がない年は、相手国が空欄の行を1行残します。演説が未収録の側は、収録資料での回数が0、出典区分が `missing` です。収録済みの演説での0回と区別するには出典区分を使ってください。

## ファイルと再集計

- 静的表示には `index.html`、`style.css`、`language.js`、`app.js`、`assets/` を使います。配布時は [THIRD_PARTY.txt](THIRD_PARTY.txt) と [D3-COMPONENT-NOTICES.txt](D3-COMPONENT-NOTICES.txt) を同梱してください。
- [data/mentions.csv](data/mentions.csv) は全収録演説の年、発言国、言及先、回数、出典区分です。出典区分は `UNGDC`、`UN_statement`、`UN_auto_transcript` の3種です。各行は原則として1年×1発言国×1言及先で正の回数を持ちます。他国への言及が計0回の演説は言及先を空欄にした0の行を収録し、演説未収録の国・年の行は含めません。国コードは3文字を基本とし、旧国家等に独自コードを使います。

- `python tools/check.py` で辞書の照合、欠測値、収録件数、CSVと画面の一致を確認します。
- 再集計が必要なときだけ、Python 3.10 以上と Poppler の `pdftotext` を用意し、1946～2025年の TXT フォルダーまたはそれを含むZIPを指定します。公開用ディレクトリの外にキャッシュを置きます。

```sh
python tools/build.py ../UNGDC_1946-2025/TXT ../un-text-cache
python tools/check.py
```

`tools/build.py` は2026年分を国連サイトから取得してキャッシュし、`assets/counts.js` と `data/mentions.csv` を更新します。自動文字起こしは各演説ページのダウンロード機能を使用します。公開元の変更で再取得できない場合は同じページの英語原稿・文字起こしをキャッシュに `2026-TUV.txt` のようなファイル名で保存できます。上記サイトの差し替えや抽出環境により再集計値が変わる場合があります。

## 参照先

- [GitHub でリポジトリを作成する](https://docs.github.com/ja/repositories/creating-and-managing-repositories/creating-a-new-repository)
- [リポジトリへのファイル追加](https://docs.github.com/ja/repositories/working-with-files/managing-files/adding-a-file-to-a-repository)
- [GitHub Pages の公開元の設定と公開範囲](https://docs.github.com/ja/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)

## 表示の検査

Python 版 Playwright と Chromium が使える環境では、リポジトリ直下で `python tools/check_views.py` を実行できます。全相手国と全収録年について双方向の合計と差を元データと照合し、初期表示、矢印の太さと向き、同数の表示、年別集計の絞り込み、CSVを確認します。
