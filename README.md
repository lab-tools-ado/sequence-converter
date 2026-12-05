# DNA / RNA Sequence Converter｜シーケンスコンバーター・塩基配列変換システム

公開URL: **https://lab-tools-ado.github.io/sequence-converter/**

DNAやRNAの塩基配列を **「逆相補鎖（Reverse Complement）」「逆向き（Reverse）」「相補鎖（Complement）」「T ⇔ U 変換（T/U Swap）」** の4種類に正確に変換し、**FASTA形式** または **改行なし文字列** としてワンクリックで切り替え・コピー・ファイル保存できる研究用Webアプリケーションです。

* **英語（初期表示）⇔ 日本語 ワンクリック切り替え対応**（次回開いた際も同じ言語設定を自動で維持します）
* **出力切り替えタブの自動追従**: 通常時は「入力枠の下・出力枠の上」に配置され、下にスクロールすると画面最上部に固定されて残り続けます。
* **4つのタブ別の利用回数・アクセス解析（GoatCounter）対応**（Cookie不使用・塩基配列データは一切送信しません）
* **Google検索エンジン最適化（SEO / 構造化データ / サイトマップ）対応済み**

---

## 1. すぐに手元のパソコンで使う方法（インストール不要）

1. このフォルダ内にある **`index.html`** をダブルクリックして、ブラウザ（Google Chrome / Microsoft Edge / Firefox / Safari 等）で開いてください。
2. 初期表示は英語（English）です。画面右上の **`[日本語]`** ボタンを押すと瞬時に日本語表示に切り替わり、次回以降も日本語で開きます。
3. 画面下部の **「自己診断テストを実行（Run Self-Test）」** ボタンを押すと、全42項目の単体テストがその場で実行され、変換ロジックが100%正常に動作していることを確認できます。

---

## 2. ファイル構成とコードの確認方法（全9ファイル）

文字列処理の正確性を直接ご確認いただけるよう、画面デザイン・翻訳テキスト・SEO設定と塩基変換ロジックを完全に分離しています。

| ファイル名 | 役割 | ご確認の目安 |
| :--- | :--- | :--- |
| **`converter.js`** | **【最重要】塩基配列変換のコア処理専用ファイル** | **このファイル1つを開くだけで、すべての変換ルール・塩基対応表をご確認いただけます。** |
| `test_converter.js` | 変換ロジックの自動検証テスト（全42項目） | 既知の配列と期待される変換結果の一覧が記述されています。 |
| `i18n.js` | 英語（デフォルト）と日本語の表示テキスト辞書 | 画面上のラベル・説明文・用語ガイド・プライバシー表記の日英対訳データです。 |
| `index.html` | アプリの画面構造・SEO構造化データ・Search Console認証タグ | 外部通信先制限（CSP）や検索エンジン向けメタ情報を含みます。 |
| `style.css` | 視認性の高い等幅フォントとスクロール固定タブのデザイン | 塩基の誤読を防ぐクリーンなスタイル定義です。 |
| `app.js` | 画面制御・言語記憶・ファイル読込・4タブ別GoatCounter計測 | 16行目に `GOATCOUNTER_SITE_CODE = 'lab-tools-ado'` が設定済みです。 |
| `sitemap.xml` | Google検索エンジン用サイトマップ | Googleクローラーに公開URLを正確に伝えるXMLファイルです。 |
| `robots.txt` | 検索クローラー案内ファイル | サイトマップの場所（`sitemap.xml`）を指定しています。 |
| `README.md` | 本説明書 | 使い方・アクセス解析の見方・GitHub更新手順を記載しています。 |

---

## 3. GoatCounter でのアクセス数・4つのタブ人気度の見方

管理画面（`https://lab-tools-ado.goatcounter.com`）にログインすると、通常のページ閲覧数に加え、以下のイベント名で機能別の利用回数を確認できます。

* **4つのタブそれぞれの表示・利用回数を比較したいとき**:
  上部の検索フィルター欄に **`tab-`** と入力すると、以下の4つが並んで人気順を比較できます。
  * `tab-1-reverse_complement` : タブ利用: 1. 逆相補鎖 (Reverse Complement)
  * `tab-2-reverse` : タブ利用: 2. 逆向き (Reverse)
  * `tab-3-complement` : タブ利用: 3. 相補鎖 (Complement)
  * `tab-4-tu_swap` : タブ利用: 4. T⇔U変換 (T/U Swap)
* **4つのタブそれぞれのコピー実行回数を比較したいとき**:
  検索フィルター欄に **`copy-`** と入力すると、`copy-1-reverse_complement` 〜 `copy-4-tu_swap` の回数を比較できます。
* **ファイル保存・ファイル一括読込の回数**:
  `download-1-reverse_complement` 等および `file-upload` として記録されます。

---

## 4. GitHub Pages の更新と Google Search Console 完了手順

1. **GitHub リポジトリへ9ファイルを上書きアップロードする**
   * GitHub の `sequence-converter` リポジトリを開き、**「Add file」→「Upload files」** をクリックします。
   * 上記の **9つのファイル**（`index.html`, `style.css`, `converter.js`, `test_converter.js`, `i18n.js`, `app.js`, `sitemap.xml`, `robots.txt`, `README.md`）をドラッグ＆ドロップし、下の **「Commit changes」** を押します（※個人メモ用の `.txt` は含めないでください）。
2. **Google Search Console で所有権の「確認」を押す**
   * アップロードから1〜2分待った後、Google Search Console の「HTML タグ」画面に戻り、**「確認」** ボタンを押します（「所有権を証明しました」と表示されます）。
3. **サイトマップとインデックス登録を送信する**
   * Search Console 左メニューの **「サイトマップ」** を開き、`sitemap.xml` と入力して **「送信」** を押します。
   * さらに Search Console 最上部の検索バーに `https://lab-tools-ado.github.io/sequence-converter/` を入力して Enter を押し、**「インデックス登録をリクエスト」** をクリックすると、Google検索への登録が最短で開始されます。
