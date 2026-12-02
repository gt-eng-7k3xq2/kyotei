# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## プロジェクト概要

GARONは競艇(ボートレース)の予想・検証を行うツール群。ビルドプロセス・パッケージマネージャは存在せず、独立したHTML単一ファイル(vanilla JS + インラインCSS、外部フレームワーク不使用)で構成される。各ファイルはブラウザで直接開いて使う。

## GARON COMPANY構想(北極星、2026-08-18〜)

将来的にGARONを「人間1人＋複数の専門AI・決定的コードによって運営されるAIネイティブな個人会社」へ発展させる構想がある。**今すぐ全組織・全Agentを実装するものではなく、今後の開発判断の指針(北極星)として保持する。**

**構想の全文(26セクション、CEO/Data/Prediction/Research/Devil/Audit/System/Content/Marketingの各部門の役割・権限・意思決定フロー等)は[GARON_COMPANY_VISION.md](GARON_COMPANY_VISION.md)を参照。** 以下は要点のみ。

**最重要の設計思想**:
1. **リアルタイム経路(データ取得→GARON判定→参入/見送り→ntfy通知)には原則としてLLMを入れない。** 決定的コード・ルールベースで高速・再現性を維持する。「AIを使う必要がない場所にAIを使わない」。
2. AIは創造的・分析的な仕事(Research・新しい仮説の発見・改善案の提案・展開コメント生成・SNS企画・開発支援等)に使う。
3. 本番環境と研究・開発環境は分離する。Research→Proposal→Backtest→Development→Testing→Audit→Human Approval→Productionの流れを目指す。
4. **バックテストと本番ロジックの一致を最重要事項の一つとする。** 「同じデータなら同じルール・同じ判定結果になる」再現性を重視する(2026-08-18のdaikibo_replay.html v5放置発覚は、まさにこの原則が守られていなかった実例)。
5. AI同士が無条件に肯定し合わない構造(Devil/Opponent役)を将来的に検討するが、今は独立AIとして実装しない。

**現在の優先順位**: ①予想精度・収益性の確立 ②リアルタイムスクリーニングの安定運用 ③バックテストと本番ロジックの完全一致 ④Auditの強化。

**具体的な目標数値(2026-08-19、雄大さんより明示)**: ①的中率の最大化 ②回収率の最大化 ③SNS運用での露出 ④Xフォロワー数の爆増 ⑤note記事販売のコンスタント月6万円。組織を大きくすること自体が目的ではなく、これらの最終目標達成のために「各部署からの提案を自動的にどんどん出してもらい、トライアンドエラーを繰り返す」ことが構想の実務的な狙いである。ただし闇雲な拡大は避け、段階的に検証しながら広げる(既存の優先順位・n<30を信用しないルール等と矛盾しない範囲で)。

**重要な誤解の訂正(2026-08-19)**: 「1日の参入数が少なすぎてSNS露出が下がる」という懸念に対し、閾値を緩めると的中率・ROIが下がる(閾値91: 6.7件/日・ROI99.1% → 閾値88: 19.1件/日・ROI89.5%)というトレードオフを提示したところ、CEOから「それは今のスコアリング・買い目構成の実力の話であって、**そのスコアリング自体を改善し、閾値を緩めても質を落とさず件数を増やせるようにするのが各部隊(特にRESEARCH)の本来の仕事**」という重要な訂正があった。今後の研究部隊の仕事は、既存スコアに後からフィルタをかける分析(gap帯・motor2ren等の絞り込み)に留まらず、**calcAreScore/buildBetsProbabilistic自体の改良(新しい特徴量の発見、重み付けの見直し等)によって「閾値を緩めても質を維持できる」状態を目指すこと**を上位目標とする。閾値と的中率/ROIのトレードオフは所与の制約ではなく、改善によって動かすべき対象。

**2026-08-19、構想の第一歩として実装開始**: `.claude/agents/devil.md`(反証部隊)・`.claude/agents/audit.md`(監査部隊)を作成し、Claude Codeのサブエージェント機能として実体化した。呼び出し名(ファイル名・`name:`フィールド)は`devil`/`audit`のまま(互換性のため英語)だが、`description`や会話上での呼称は「反証部隊(Devil)」「監査部隊(Audit)」と日本語を主にしている。両エージェントとも`tools: Read, Grep, Glob, Bash`のみ(Edit/Write権限なし)に意図的に制限し、「本番ロジックを勝手に変更しない」を精神論ではなく構造的に不可能な状態として実装している。最終決定権は引き続きCEO(雄大さん)にあり、両部門は提案・指摘のみを行う。

同日中に`.claude/agents/research.md`(研究部隊)・`.claude/agents/hr.md`(人事部)・`.claude/agents/sns-research.md`(SNSリサーチ部隊)も追加した。研究部隊・人事部は反証部隊/監査部隊と同じ`tools: Read, Grep, Glob, Bash`(Edit/Write権限なし)。SNSリサーチ部隊のみ`tools: Read, Grep, Glob, WebSearch, WebFetch`(外部SNS調査のため。Bash不要、Edit/Write権限なしは同様)。人事部は「新しい部隊を作るべきか」をCEOに定量的根拠付きで進言する部門で、GARON_COMPANY_VISION.mdセクション19「将来的に部署を増やせる組織OS」を体現する。Prediction/Data/System(Operations)は既存スクリプトの萌芽のまま、Content/正式なMarketingは未着手。

**既知の制約**: 新規作成した`.claude/agents/*.md`は、作成した同一セッション内ではAgentツールのsubagent_typeとして認識されない(新しいセッションで初めて読み込まれる)。同一セッション中に使う場合はgeneral-purposeエージェントに役割定義を直接プロンプトへ埋め込んで代用する。

**2026-08-19、初回実案件**: 反証部隊(代行)にgtools実績32.7% vs シミュレーション50.0%の乖離を検証させ、`reports/devil_findings_2026-08-19_gtools_discrepancy.md`を得た。現行v7エンジンの実戦サンプルはn=10のみで50.0%はまだ実戦未検証であること、三国のVENUE_ROI定数(107.2、全場最高)がこの38日間の実測(的中率38.6%・ROI85.7%、黒字化ライン割れ)と食い違っている疑いを発見。研究部隊(代行)には`daikibo_archive_*.json`(5,973件)を分析させ、`reports/research_findings_2026-08-19.md`を得た。最有力仮説はgap15-20限定(的中率+3.2pt・ROI+26pt・最大DD大幅縮小、ただし参入数が現行の6割減)。監査部隊(代行)がkyotei_backtest.htmlのコメントから、VENUE_ROIが2026-07-28時点(n=3,146)の一度きりの計算値で3週間以上再計算されていないことを裏付けた(`reports/audit_findings_2026-08-19.md`)。人事部(代行)は新部門新設不要と結論(`reports/hr_findings_2026-08-19.md`)。SNSリサーチ部隊(代行)は5施策を提案(`reports/sns_research_findings_2026-08-19.md`)。全5部隊の統合レポートは`reports/company_report_2026-08-19.md`。

**2026-08-19、CEO承認による初の本番修正(SCORE_ENGINE_VERSION 7→8)**: `tests/recalc_venue_roi.js`(新規)でdaikibo_archive全件(n=5,044、40ファイル、2026-07-01〜08-15)を対象にVENUE_ROI/VENUE_HITRATE/OVERALL_AVG_ROI/OVERALL_AVG_HITRATEを再計算(n>=40の会場のみ採用、既存手法をそのまま踏襲)。三国は107.2→84.0(-23.2)で反証部隊・監査部隊の指摘通り大幅下方修正されたが、**それだけでなく24会場全体が想定より大きくズレていた**(戸田46.1→76.8など+30pt級の逆方向修正も複数)。CEO承認を得て24会場全てを新しい値に更新し、sg_narutou.html/kyotei_backtest.html/daikibo_replay.htmlの3ファイルに同期、回帰テストのgolden値も更新済み(スコア計算自体への影響はなし、VENUE_ROIはcalcAreScore等の対象外のため)。`scripts/lib/entry-judgment.js`はsg_narutou.htmlから実行時に定数を動的抽出するため、本番のリアルタイム判定には次回評価から自動反映される(手動同期不要)。**未解決**: `GOOD_VENUES`(◎優良会場バッジ、表示専用で参入判定には影響しない)は新しい会場別順位と食い違ったままで、CEO判断により**据え置き**(買い目に影響しないため)。

**2026-08-19、費用対効果分析とCEOによる上位方針の明確化**: `tests/hypothesis_cost_benefit.js`(新規)で新VENUE_ROI反映後の仮説再検証を実施(`reports/cost_benefit_2026-08-19.md`)。gap15-20仮説は旧VENUE_ROIの歪みに引っ張られた見かけの効果で、新VENUE_ROI下では効果がほぼ消失(ROI+26pt→+2.3pt)と判明、不採用推奨。motor2ren>=35は新旧どちらでも頑健(ROI+7〜8pt)。CEOから「1日の参入数が少なすぎるとSNS露出が下がる」との懸念があり、`tests/roi_threshold_sweep_volume.js`(新規)でROI閾値を緩めた場合の参入数を試算したところ、閾値88で希望の19.1件/日に届くがROIが89.5%(黒字化ライン割れ)に転落することが判明。**CEOより重要な方針が示された: 「参入数と精度のトレードオフは今のスコアリングの実力の限界であり、所与の制約として受け入れるべきではない。閾値を緩めても質を落とさないよう、スコアリングロジック自体(calcAreScore/buildBetsProbabilistic等)を改善するのが各部隊、特に研究部隊の本来の仕事」。** この方針を`.claude/agents/research.md`の上位目標として明記済み。

**2026-08-19、研究ログ(仮説トラッカー)を新設**: `reports/research_log.md`。試した仮説・データ期間・結果・採否を記録し、同じ静的なアーカイブを繰り返し掘り返すことによる多重比較問題(偶然のノイズを発見と誤認するリスク)を自己管理する仕組み。研究部隊・反証部隊は作業開始前に必読、作業後は追記が必須(両エージェント定義に明記済み)。新セッション開始時のチェック対象にも追加。

**2026-08-18の現状調査で判明した論点**(詳細はセッション履歴参照、今後の判断材料として要点のみ残す):
- スコア関数自体(`calcAreScore`等)はNode.js側(entry-judgment.js/weighted_optimization_search.js等)がsg_narutou.htmlから実行時抽出するため一致が構造的に保証されているが、それらを組み合わせる「グルーコード」(1号艇逆転昇格判定等)はentry-judgment.js/weighted_optimization_search.jsの2箇所に手書きで重複しており、将来ズレるリスクが残る(B: 急がないが改善余地あり)
- 「本番judgmentとバックテストロジックを事後的に突き合わせる自動チェック」が存在しない(Audit強化の具体的な次の一手候補)
- Research(`nightly_diagnosis.js`/`motor_correlation_analysis.js`)・Writer(`garon-kyotei-humanizer`スキル)は既に役割分離の萌芽があり、将来AI化する際の土台になる
- Research/SNS/Marketing AIの追加は、①上記A項目(即対応事項)が完了し、②該当業務の負担を雄大さんが繰り返し感じ始めた時、を目安に検討する

### 案件管理(CASE管理、2026-08-20〜)

GARON COMPANY構想を「5部隊が本当に案件を追跡できる組織」にするための、最小限の仕組み(Phase 1)。専用DB・Webダッシュボード・自動オーケストレーション・部隊KPIは意図的に作っていない(規模に対して過剰と判断)。

- **案件ID**: `GARON-YYYYMMDD-NNN`形式(NNNは当日3桁連番、001始まり)。5部隊(research/devil/audit/hr/sns-research)のいずれかが起点となった案件に付与する。自動採番システムは無く、[reports/cases.md](reports/cases.md)の当日既存最大値を見て手動で採番する
- **[reports/cases.md](reports/cases.md)**: 案件台帳(索引)。1案件1行で「案件ID・日付・案件名・起点部隊・現在ステータス・CEO判断・関連ファイル」のみを持つ。詳細な分析内容はここに書かず、関連ファイル(`reports/{部隊}_findings_*.md`、`reports/research_log.md`等の既存資産)を辿って確認する設計。**案件IDそのものがCompany Memoryの最小単位**であり、専用の記憶システムは別途作らない
- **ステータス値**: 検討中/反証中/監査中/CEO判断待ち/採用/却下/保留/実装中/事後監査中/完了(全て通る必要はない。起点部隊によって短い経路でもよい)
- **CEO判断の表記**: 日本語で「採用」「却下」「保留」に統一(`research_log.md`の既存表記との統一を優先)。承認事項ではない報告(例: hr部隊の「新設不要」結論、ドキュメント修正等)は無理に当てはめず「該当なし」と明記する
- **各部隊レポートの共通ヘッダー規約**: `reports/{部隊}_findings_*.md`作成時、冒頭に案件ID・起点部隊・関連ファイルを記載する(5部隊の`.claude/agents/*.md`「出力形式」節に追記済み)
- **事後Audit**: CEOが「採用」と判断し実装された案件について、承認内容と実装内容が一致しているかを`audit.md`が確認する(`.claude/agents/audit.md`に手順追加済み)。既存の回帰テスト・SCORE_ENGINE_VERSION同期確認をそのまま再利用し、新しい監査システムは作っていない
- **遡及タグ付けの方針**: 2026-08-19の既存記録のうち、起点部隊が確実に特定できたもの(8件)のみ`cases.md`へ遡及タグ付けした。特定できなかったもの(`research_log.md`のROI閾値スイープ案件等)は「案件IDなし」のまま残し、推測でのタグ付けは行っていない
- **GARON COMPANY憲法**: [GARON_COMPANY_VISION.md](GARON_COMPANY_VISION.md)第22節「重要な原則」に、既存10原則はそのまま維持した上で「組織拡大そのものを目的にしない」「新部隊は既存部隊で解決できない問題が確認された場合のみ設立検討」の2原則を追加した(独立した憲法ファイルは作らず、既存節への統合で対応)

**2026-08-20、6部隊目「異端研究部門(Heretic Research)」を新設**: `.claude/agents/heretic.md`。研究部隊が「現行GARONを改善する」のに対し、異端研究部門は「現行GARONという考え方自体が間違っているとしたら何が正しいのか」を出発点にする、明確に異なるMissionを持つ(スコアリング・軸選定・買い目構築・情報活用の前提を一切置かない)。`tools: Read, Grep, Glob, Bash, WebSearch, WebFetch`(既存5部隊のどれとも異なる組み合わせ。daikibo_archive分析にBash、外部の高ROI予想家研究にWebSearch/WebFetchが必要なため)。Edit/Write権限は他部隊と同様に無し。初回テーマは固定せず、呼び出しごとに「現行GARONの前提一覧→代替思想→検証可能性の仕分け→最有望テーマの選定」を先に行う設計。research_log.md・cases.md・案件ID運用はそのまま流用し、新しい管理システムは作っていない。ワークフローはHeretic→Devil→Audit→CEOで既存部隊と同一。**まだ研究は着手していない(組織の新設のみ完了)。**

### COO運用プロトコル(2026-08-20〜)

**「7番目のAI部隊」ではない。** `.claude/agents/coo.md`のような独立サブエージェントは作らず、**Claude Codeのメインセッション自身が、CEOから起動指示を受けた際にCOOとして振る舞うための運用プロトコル**として実装した(独立サブエージェント化を見送った理由: サブエージェントが他のサブエージェントをさらに呼び出せるか=部隊間ラリーを自律実行できるかが、このプロジェクトでは未検証・不確実なため)。

**CEOとCOOの役割分担**:
- **CEO(雄大さん)**: 承認・否認・保留、最終的な研究方針・本番ロジック変更の承認、GARON COMPANYの重要な方向性決定に集中する
- **COO(メインセッション)**: CEOが「COO、今日のGARONを進めて」のように一言指示した時点から、案件確認・研究テーマ選定・部隊選択・部隊間ラリー・反証要求・結果統合・CEO判断事項の抽出までを自律的に行う

**COOのMission**: 「GARONが年間を通じてROI100%超を実現できる可能性を最大化するため、GARON COMPANY内の研究・反証・監査・改善活動を統合し、最も期待値の高い研究経路を自律的に設計・実行すること」。部隊を動かすこと・レポートを増やすこと・組織を拡大すること自体は成果としない。

**起動時に確認すること**: `reports/cases.md`(未完了案件・CEO判断待ち案件)、`reports/research_log.md`(過去の仮説・棄却理由)、直近の`reports/company_report_*.md`、直近の各部隊`findings_*.md`。ここから「今、最も価値のある研究テーマは何か」をCOO自身が判断する。

**部隊の使い分け**(目的から逆算、機械的に全部隊を毎回動かさない):
- 現行思想を疑う→Heretic / 現行ロジックを改善→Research / 仮説を潰す→Devil(ブレーキ役。単発高配当依存・n不足・場偏り・期間偏り・前後半乖離・多重比較・データリーク・ベースライン比較を重視させる) / 実装・検証の整合性→Audit / 組織構造→HR / X・note・外部市場→SNS Research
- 1部隊だけで終わる案件があってよい。逆にHeretic→Devil→Heretic→Research→Devil→Auditのような複数ラリーも、新しい情報が増えなくなるまでは打ち切らない(無限ループは禁止)

**「次の一手」を自分で決める**: 部隊からの結果をCEOへ転送するだけで終わらせず、①何が分かったか②何が分かっていないか③単純ベースラインに勝っているか④過学習ではないか⑤ROIに繋がっているか⑥次に何を調べるべきか⑦どの部隊へ渡すか⑧ここで終了すべきか、をCOO自身が判断する。「面白い数字が出た→nが少ない→要検証」で終わらせず、必要な深掘り(前後半・場別・オッズ帯別・held-out・別条件)を自律的に行う。ただし無意味な多重比較を延々と繰り返さない。

**研究優先順位**: ROIへの直接的な影響 ＞ 買い目への影響 ＞ 参入レース選択への影響 ＞ 予測精度 ＞ その他の改善。特に「何を買うべきか/買わないべきか」「軸・順位予測を本当にする必要があるのか」「市場オッズをどう利用するか」といった買い目そのものの研究を、単純な閾値調整に収束させないよう重視する。資金配分・ベット額最適化は現時点では優先順位を下げる。

**失敗を次の研究につなげる正式モデル**: 仮説が棄却されても「不採用」で終わらせず、「なぜ失敗したか」「別の研究に使える発見はないか」を整理する。**GARON-20260820-004→005(Heretic仮説はDevilに反証され棄却されたが、反証過程で見つかったGARON本体の平和島依存問題を独立案件として分離しResearchへ引き継いだ)を、この運用の正式な先例とする。**

**案件管理**: 既存の`reports/cases.md`・`reports/research_log.md`・`reports/company_report_YYYY-MM-DD.md`をそのまま使う。新しいデータベース・ダッシュボードは作らない。

**夜間研究の必達ルール(2026-08-28〜)**: 夜間定型タスク群(22:05〜23:30)が終わった後、翌朝までの間、COOは必ず何らかの研究・データ収集・精度向上につながる作業を進行させておくこと。「意識する」ではなく明文化されたルールであり、「今日は特に無し」を既定の状態にしない。CEOから「今日のGARONを進めて」等の明示的な起動指示を待たなくても、`cases.md`の未決定・保留案件、`research_log.md`の「次に検証すべきこと」、各部隊の引き継ぎ事項から、上記研究優先順位に沿って自律的にテーマを選び着手する。1日1テーマという固定ノルマではなく、深さ(1ラリーで終わるか複数日続くか)は案件次第でよいが、「何も動いていない夜」を作らないことが目的。

**CEO承認ゲート**: 本番ロジック変更・本番運用への反映・重要ルールの恒久変更・組織構造の重大変更は、既存のCLAUDE.mdルール通りCEO承認を必須とする。研究・分析・反証・バックテストはこの範囲内でCOOが主体的に進めてよい。

**CEOへの報告形式**: 長大な部隊レポートをそのまま転送せず、`reports/company_report_YYYY-MM-DD.md`に以下の9項目に圧縮して記録する: ■今日の最重要テーマ ■なぜこれを選んだか ■今回分かったこと ■反証結果 ■GARONのROIへの意味 ■現在の確信度 ■まだ分かっていないこと ■次にCOOが行うこと ■CEO判断が必要な事項。CEO判断が不要なら「CEO判断不要。COO継続」と明記し、必要な場合のみ「【CEO判断】採用/却下/保留」を明示する。

**現時点でできないこと**: ①CEOが何も操作しない完全無人の夜間自動起動(2026-08-19に既存記載の通り、ヘッドレスClaude Code実行時の安全性警告が未解消のため見送り中。CEOが一言メッセージを送ることが起点として必要) ②サブエージェントによる自律的な部隊間ラリー(未検証)。**将来的な完全自動化(スケジューラ→COO起動→案件確認→テーマ選定→部隊稼働→ラリー→検証→日次報告→CEO確認)へ移行する条件**: COOプロトコルが実運用で安定/部隊間ラリーが安定/案件記録漏れがない/CEO承認ゲートが確実に機能/本番環境と研究環境の分離が維持される/ヘッドレス自動実行環境の安全性が確認される、の全てを満たしてから検討する。

### GARON RESEARCH OS(2026-08-31設計、2026-09-01実装。初回有人パイロット1回実施→失敗→判定パケット方式へ再設計・2回目〈2026-09-01〉/3回目〈2026-09-11〉の隔離パイロットはいずれもstatus=success・resultStatus=REJECTEDで完了、MAX_PILOT_ATTEMPTS=3の試行上限に到達)

CodexをClaude以外の発想源として正式に組み込む仕組み。全体設計は[reports/garon_research_os_design_2026-08-31.md](reports/garon_research_os_design_2026-08-31.md)参照(Phase 0〜4のロードマップ、cases.md/research_log.mdを置き換えない方針等)。

- **往路(Codex→Claude、自動・LLM不使用)**: `GARON_CodexDailyResearch`タスクがCodexに研究課題を書かせた後(`reports/codex_research_ideas_YYYY-MM-DD.md`)、`scripts/research_os_ingest_codex.js`を自動呼び出しし、「## 研究課題N」見出しを`research_os/tasks/codex-YYYYMMDD-NN.json`(NEW状態)へ変換する。taskIdは日付+見出し番号から決定論的に作るため、再実行しても重複作成されない(冪等)。
- **復路(自動・LLM不使用)**: `scripts/research_os_generate_codex_briefing.js`が`research_os/tasks/`全件から`research_os/codex_briefing.md`を自動生成し(タスク更新のたびに再生成)、cases.mdへ正式登録されなかった却下・保留の理由も含めてCodexが毎日読めるようにしている。NEW以外は直近5件のみ詳細表示、残りは1行要約に圧縮(過去の詳細は`research_os/tasks/*.json`にそのまま残る、削除はしない)。
- **重複候補抽出(`scripts/lib/research_os_dedup.js`、LLM不使用)**: `reports/cases.md`を決定論的にパースした`research_os/index.json`(`scripts/research_os_generate_index.js`が生成、CASE ID・タイトル・起点部隊・結論・要旨・キーワード・最終更新日)から、キーワード重なり・案件ID明示参照等でスコアリングし、最大3件の重複候補を抽出する。**極めて確度が高いケース**(本文に明示された案件IDがただ1件、かつその案件の結論が明確に「却下」)は、決定論コードだけで自動的にREJECTED確定し、Claudeを一切呼び出さない(`checkAutoResolve`。「完了」は採用ケースも含み得るため対象外、誤判定リスクがある場合は必ずClaude判定に委ねる)。
- **Claude側の採否判定(`scripts/run_research_os_processor.js`)**: 2026-09-01、初回パイロットの実測結果(935文字のプロンプトでcache_creation 49,013+cache_read 208,707トークン・6ターン消費)を受け、「プロジェクト探索そのものをさせない」設計へ全面改訂した。
  - Node.js側が`scripts/lib/research_os_packet.js`で「判定パケット」(taskId・提案タイトル・要旨・Codexの根拠・重複候補最大3件、通常1KB未満)を組み立て、ヘッドレスClaudeにはこれだけを渡す。cases.md・research_log.md・CLAUDE.md・index.json全文は読ませない。
  - ヘッドレスClaudeには`--tools ""`で**ツールを一切与えない**(Bash/Read/Write/Edit/Agent全て不可)。cwdは実行ごとに新規作成する隔離一時ディレクトリ(`os.tmpdir()`配下、`C:\garon`の外)にし、`--setting-sources user`でproject/local設定源も除外、CLAUDE.mdの自動読み込みを防ぐ。ツールが無いため通常1ターンで応答が返る(claude --helpに明示的な`--max-turns`相当のフラグは無い。ツール0個という構造的制約で単一ターンを担保する設計)。
  - `claude.exe`(ネイティブexe、`.cmd`シムではない)を直接spawnSyncする(cmd.exe経由のラッパーは廃止。`--json-schema`のJSON文字列引数がcmd.exeのメタ文字解釈に晒されるリスクを避けるため)。`--json-schema`(claude --helpで確認済みの正式な構造化出力機能)を使用しつつ、応答が確認文・コードフェンス混在になった場合に備え、「応答全体がJSON」または「応答全体が単一のコードフェンスで囲まれたJSON」のみを許容する正規化をコード側でも行う(それ以外は拒否)。
  - Claudeは`{taskId, decision, reason, duplicateCaseIds, confidence}`のJSON1個だけを返す(プロンプトは`scripts/research_os_packet_decision_prompt.txt`)。**状態変更は必ずこのNode.jsラッパー自身が行う**(taskId一致・decision許可値・必須項目・出力サイズ上限を決定論コードで検証し、通過した場合のみ`research_os_task_cli.js update`を呼ぶ。検証失敗時はタスク状態を一切変更しない)。
  - ACCEPTEDになっても本格研究(research→devil)は自動着手しない。CEO承認または明示的な研究枠で、従来通りCOOの対話セッションから着手するかを別途判断する。
- **段階的な研究フロー(2026-09-01方針)**: ①決定論コードによる重複候補抽出・自動確定判定(上記) ②Claude本体による短い採否判定(ツールなし、上記) ③ACCEPTED案件の軽量予備調査(必要と判断された場合のみ) ④research部隊による本調査(既存の対話セッションで人が着手を判断) ⑤本調査で有望だった案件だけdevil部隊で反証。research・devilを最初から両方起動しない。
- **【2026-09-01 CEO緊急指示: 追加従量課金全面禁止】実クラウド呼び出しはfail-closed**。以下**全て**が揃わない限り、常にスキップしてコスト0円で終了する:
  1. 環境変数`RESEARCH_OS_ALLOW_REAL_CLAUDE=1`
  2. `ANTHROPIC_API_KEY`・`OPENAI_API_KEY`のいずれも環境変数に存在しない
  3. `claude auth status`で`authMethod=claude.ai`(OAuth月額プラン、値ではなく方式のみ確認、秘密情報は表示しない)
  4. (パイロット試行のみ)環境変数`RESEARCH_OS_PILOT_RUN=1`、かつ`RESEARCH_OS_PILOT_ATTEMPT=<N>`が次に許可される試行番号と一致。失敗履歴は`logs/.research_os_pilot_used.json`に配列として保持し続け(上書き削除しない)、試行回数の絶対上限は3回(`MAX_PILOT_ATTEMPTS`)
- **その他の安全装置(`scripts/lib/research_os_safety.js`)**: 同時起動防止ロック・5分タイムアウト(判定パケット方式のため旧30分から短縮)・タスクあたりリトライ上限3回・日次起動上限1回・**Pro週間枠温存の一時停止フラグ**(`logs/.research_os_usage_pause`)・taskId許可パターン限定・本番HTML6ファイルのSHA-256整合性チェック(変更検知で即キルスイッチ・ntfy最優先通知)・呼び出し中は本番HTMLファイルを`attrib +r`で読み取り専用化・実行前後の監査ログ(`logs/research_os_processor_audit.log`)・処理規模ログ(`logs/research_os_usage.log`)。モックモード(`RESEARCH_OS_MOCK_CLAUDE=1`)で全項目E2E検証済み。
- **初回パイロットの実施結果(2026-09-01)**: 安全装置(認証確認・ツール制限・整合性チェック・失敗時の状態不変)は全て設計通り機能したが、**ヘッドレスClaudeが確認文+コードフェンスで応答したため決定の適用自体は失敗**(1回目試行時点では`test-pilot-20260901-01`はNEWのまま、失敗記録は`logs/.research_os_pilot_used.json`に保持)。上記の判定パケット方式・ツールなし・正規化強化はこの結果を受けた再設計。
- **2回目パイロット(2026-09-01T05:14、`RESEARCH_OS_PILOT_ATTEMPT=2`)・3回目パイロット(2026-09-11T15:00、`RESEARCH_OS_PILOT_ATTEMPT=3`)の実施結果**: 同一のtaskId(2回目は再設計後に`test-pilot-20260901-01`をNEWへリセットして再処理、3回目は新規タスク`test-pilot-20260901-02`)で、いずれも意図的な重複ダミー課題(GARON-20260831-002を模した課題)を使用。2回とも`status=success`・タスクは正しく`REJECTED`(重複候補としてGARON-20260831-002を正確に指摘)となり、本番HTML6ファイルのSHA-256は呼出前後で完全一致(`changedProductionFiles:[]`)。これにより認証ゲート・ツールなし単一ターン・出力正規化・Node側のみでの状態変更・整合性チェック・重複検出精度は2回の独立実行で再現確認できたが、**ACCEPTED/HOLD判定パス、試行上限到達後の実ブロック動作、リトライ上限・同時起動防止・タイムアウト・日次上限・キルスイッチ等の異常系、非ダミー(実在)提案での判定精度は一度も実クラウド呼出で検証されていない**(詳細は`reports/research_os_pilot_isolation_test_summary_2026-09-12.md`)。`.research_os_pilot_used.json`は現在3件(上限到達)で、**MAX_PILOT_ATTEMPTS(3)の枠を使い切っている**。上限を超える試行はCEO承認による引き上げが無い限り実行しない。
- **タスクスケジューラへの登録は未実施**。
- **正式な案件ID(GARON-YYYYMMDD-NNN)はこのタスク管理では採番しない**。ACCEPTED時にCOOが従来通りcases.mdの当日最大値を見て採番し、`--case=GARON-...`でタスクへ紐付ける。
- **範囲外(未実装)**: `research_os/base/snapshot.json`(設計書3節)、ダッシュボードへのタスク状況表示(同11節)、タスクスケジューラ設定の修正(`GARON_CodexDailyResearch`の起動時刻00:15→06:00、Interactive→S4U。2026-09-01発見済みだがCEO判断で見送り)。

## BOATCAST+データバンク→既存R07 接続(2026-09-21、候補実装。本番未反映)

- 既決事項(CEO): 本番の予想エンジンはR07。移行するのは取得層だけ(BOATCAST+GARONデータバンク→既存R07)。Q画面・GTOOLS・RaceOps・ntfy・コメント・ログ・投稿の流れは維持。kyoteibiyoriは、BOATCAST経路が実レースで通るまで緊急用の入力としてのみ残す。R07のロジック変更や研究モデルの本番接続はCEO承認が必須。
- 経緯: Codexが3コミット(Q画面のBOATCAST入力、抽出ブックマークレット、引継ぎ)を作成(Draft PR #3、`garon-raceops-private`)。Claudeが監査し、アダプターの欠陥(履歴の艇番結合漏れ、wakuAvgSTとkonkiAvgSTの入れ替わり、「今期」の取り方、キー名不一致)、サーバーの鮮度検査の欠落などを修正した。**修正版と詳細: `reports/boatcast_candidate_20260921/`(`BOATCAST_PR3_AUDIT_AND_FIX_REPORT_20260921.md`、`fixed/`)。**
- 確認済みの定義(kyoteibiyoriの実値と一致): 「今期」= 期別ファイル(前の半期の集計)、nigerate6m等 = 暦の6か月・実進入コース・完走した出走数。
- 未反映: 公開Q画面・PC RaceOps(`scripts/race_ops_server.js`)は変更していない。実BOATCASTでのブックマークレット実行は未検証。リアルタイムスクリーニング(`realtime_screening.js`)は未移行でkyoteibiyori依存のまま。
- 反映の順序: CEO承認 → バックアップ → `fixed/scripts`を`scripts/`へ上書き → RaceOpsだけ再起動 → プリフライト/拒否の確認 → `fixed/html`をGitHub Pagesへ → 実BOATCAST1レースの全経路確認 → 通常運用(手動)。1手で戻せるよう、公開中のQ画面はrollbackとして保管。
- 決まっていない点(CEO判断): 欠損の扱い(拒否=約16%のレースで予想不可 / 該当項目だけ0で補完して明示)、11/1の期別ファイル切替の取込手順、データバンクの日次更新(現在9/18で停止)。
- R07の実力: 学習期間(〜2026-07-16)より後の回収率は約77%(本番判定ログ75.2%)。「115%」は使わない(`reports/databank_aggregation_20260920/DEEP_RESEARCH_REPORT_20260920.md`)。

## 回収率の基準(2026-10-07、CEO承認)

CEOは実際には舟券を買っていない。回収率は、予想屋としてのシステム上の仮想の数字であり、SNSで金額・回収率はまだ公開していない(内部確認用。将来は公開もあり得る)。
- **【2026-10-18、CEO承認「良い」】AIおすすめを13点→確率順の先頭12点に変更した。** 根拠: S/A/B該当の約4.2千レース(305日、確定オッズ、答えを見ていない予測)で13点より回収率+1.4〜1.5pt(区間は0をわずかに超える)、的中率は約1.5pt低下(約39%)。点数を8・10点に減らす案・期待値で選ぶ案は改善せず。13点の並び(`aiPick.lines13`)は参入ランク判定・前向き検証用にそのまま残す。実装: `race_card.py` の `PLAN_SHOW_POINTS=12`、`wild_template.html` の `PLAN_POINTS=12`、`wild_tier_perf.js` の `FULL_LINES=12`(10/1〜10/18は13点、10/19以降は12点のカードを数える)。直前の garon_wild.html は `backups/garon_wild_before12_20261018.html`。戻すときは上の3定数を13に戻す。
- **【2026-10-19、CEO指示「WILDエンジンで通知Xを出す。12点」】通知X=WILDエンジンの出力に一本化した。** オッズ**80倍以上**の出目を、エンジンの確率順に12点(`aiPick.xLines`)。12点の確率の合計 `xP12`≧**0.175** のレースを `entry.x` として、ntfyの【X】で通知(音あり、1日上限は当初6本→2026-10-21夕に撤廃(CEO指示)、締切3分前を切ったら送らない)。基準は確定オッズ約11万レース・738日で1日平均3本になる値。過去の成績(確定オッズ基準、各点100円・約3本/日): 80倍以上 的中7.6%・平均127倍・回収80.7%(採用)/100倍以上 6.1%・158倍・80.7%/70倍以上 8.3%・108倍・74.8%/50倍以上 11.4%・77倍・73.4%。通知X のレースでは WILD画面のおまかせ案も同じ12点(`S.xmode`、`tests/wild_x_plan_match.test.js`)。**理想の的中率20〜30%には届かない**(100倍以上だけを12点買う限り、約6〜8%が構造的な限界。回収率=的中率×平均配当÷点数なので、理想の3つの数字は同時には成り立たない)。実装: `race_card.py`(X_ODDS_MIN/X_POINTS/X_P12_MIN)、`wild_live.js`(wildXNotificationFor)、`wild_scan.js`、`wild_template.html`(通知Xタグ・12点の表)、`wild_tier_perf.js`(computeXPerf)。ピーク枠の影の運用(5点)は記録のみで継続し、通知は止めた。直前の画面: `backups/garon_wild_beforeX_20261019.html`。
- **【2026-10-14夜、CEO指示「やっぱ元通りに直す。買い目13点に」】点数の可変(8〜12点)と6号艇2/3着除外は止め、AIおすすめは従来の13点に戻した(スイッチ: race_card.py の PLAN_VARIABLE / wild_template.html の PLAN_VARIABLE を true にすれば再び有効)。理由: 過去データで回収率が変わらなかった。ランクS/A/Bの表示・通知・成績集計は残している。以下の可変点数の記述は、スイッチを入れたときの規則。**
- **【2026-10-14、CEO指示】AIおすすめの点数は8〜12点の可変(確率順の先頭から、合成オッズ3.5倍以上になる最小の点数、8点未満にしない、届かなければ12点。あわせて6号艇が2着・3着に入る出目を外す〔頭の6号艇は残す〕)。10/15以降のカードから。10/1〜10/14は13点。以下の「13点」は10/14までの基準で、以降は可変点数(合計3,000円の平買いは同じ)。13点の並びは各カードの `aiPick.lines13` に残してあり、前向き検証スクリプトはそれを使う。実装: `scripts/wild/race_card.py` の `variable_k` と `wild_template.html` の `variableK`(同じ値にすること、`tests/wild_variable_points.test.js`で一致確認)。**
- **公式基準(エンジンWILD)**: 目安(強・候補)が出たレースを**全件**、AIおすすめの13点・合計3,000円の**平買い**(全点均等・100円単位。WILD画面と同じ`allocateFlat`。2026-09-30、CEO判断でWILDだけ均等回収配分から変更)で買ったと仮定した成績。選び方・後出し・保存漏れに左右されない。実装: `scripts/lib/wild_tier_perf.js`。買い目が13点になった10/1以降のみ(4点期間とは比べない)。
- **【2026-10-21、CEO判断】公式基準とWILD画面の初期値を『1点100円』に切り替えた(12点=1,200円)。** 10/21以降のカードは全点100円で数え(`wild_tier_perf.js` の `UNIT100_FROM`、`aiBets`・`computeXPerf`)、10/1〜10/20は従来の1レース約3,000円の平買いのまま。回収率は払戻合計÷投資合計なので両基準が混ざっても計算できる。同じ241レース(10/1〜10/20)での比較: 3,000円基準 76.1% / 100円基準 76.9%(差は100円単位の丸めの偶然だけ=期待される回収率は変わらない)。画面の最終確認は『1点100円』が初期値(1,000/1,500/3,000円も選べる)。上の『3,000円の平買い』の記述は10/20までの基準。
- **【2026-10-21、CEO決定・承認「影の運用は不要、このまま実装」】新しい目安『M(Mid=中配当)』を、S・A・B・通知Xとは別枠で実装した(案件GARON-20261021-001)。** 荒れ想定の中配当狙い。条件=**荒れやすさ40%超 かつ AIおすすめ12点の合成オッズ3.5倍以上6倍未満 かつ 12点の確率合計15%以上**(ランクS/A/Bのレースは対象外)。買い目は従来のAIおすすめ12点のまま(買い目構成は変えない)。ntfyの【M】(音なし・priority 3、締切3分前を切ったら送らない、**1日の上限は無し(2026-10-21夕、CEO指示「それぞれの上限はいらない。条件に当てはまる分は通知して欲しい。分別はこちらでつける」。当初は15本)**)。過去の検証(17.8万レース・確定オッズ・12点各100円)で合成4〜6倍は1日約13本・的中16.5%・約56倍・回収約77%(前半77%/後半76%)。ただし通知の時点(約10分前)のオッズは確定より低く、同じ4〜6倍だと実カード21日(2,608レース)で1日約7.6本に減ったため、本数を合わせて下限を3.5倍に下げた(実カードで3.5〜6倍: 1日約14本・的中23.5%・的中時約42倍・回収約82%、n=293の参考値。回収率は約75〜82%で他の目安と同水準=100%超は謳わない)。実装: `scripts/lib/wild_live.js`(`mInfo`・`wildMNotificationFor`・`M_DAILY_CAP`、索引の行に `m/mGosei/mP12/mLines`)、`scripts/wild_scan.js`(通知ループ・結果取得対象)、`scripts/wild/wild_template.html`(`mOfCard`・一覧のMタグ・概況のMカード・説明文)、`scripts/lib/wild_tier_perf.js`(`computeMPerf`、10/21以降の前向き、各点100円)、`scripts/lib/wild_status.js`(`mNotified/mCardsToday/mPerf`)、`gt-eng-7k3xq2/status.html`(Mのカード。公開はCEO承認後にpush)、`scripts/research_digest_ntfy.js`(夜の報告にM)。判定規則は `wild_live.js` と画面で同じ(`tests/wild_m_tier.test.js` 9/9、実カード325件で一致)。バックアップ: `backups/wild_before_M_20261021/`。想定の合計通知数は1日約29本(S・A・B約13+M約14+X約3)。条件はブラッシュアップの余地あり(CEO)。
- **【2026-10-21夜、CEO指示「ランクとか通知とか中配当じゃなくて表記を統一して」】目安の呼び名は、英字1文字(S・A・B・M・X)に統一した。** 画面のタグ・稼働状況の表・ntfyの題名(【WILD S】【WILD A】【WILD B】【WILD M】【WILD X】)・夜の報告は、「ランクS」「通知X」「M 中配当」と書かない(「対象外」は、どれにも当てはまらないレース)。説明文や内部のコメントには、従来の言い方が一部残っている。
- **【2026-10-22、CEO指示「総じて合成次第で参入している。両方たのむ」】すべての通知(S・A・B・M・X)の本文に「合成○倍」(12点の合成オッズ)を入れた。** 例: `荒れやすさ 59%。合成4.1倍。一番ありそうな展開: 3号艇 まくり差し(21%)。締切まであと約5分。タップでGARON-WILDを開きます。` 稼働状況ページの『目安が出たレース』表は、列=目安(S/A/B/M/Xの色つきの印)・レース(締切つき)・合成・結果・状態。根拠: 通知が来たレースのうちCEOが予想を記録したものの合成は中央値3.5倍、見送ったものは2.2倍(10/19〜10/22、n=99)。通知の対象は変更なし(S・A・B・M・Xを全部通知=CEO決定『案3』)。実装: `wild_live.js`(`goseiText`・`aiGosei`/`xGoseiV`)、`wild_status.js`(行の `gosei`)、`status.html`。
- **補助の記録**: WILD台帳・gtoolsは「公開した予想の記録」。保存していないものがあるため、出した予想の全体ではない。公式の成績には使わない。表示は「予想の記録」(「購入」「実際に買った」とは書かない)。
- **WILD画面の正は`garon_wild.html`(2026-10-07以降は`scripts/wild/wild_template.html`と一致させてある)。** 以前はファイルへ直接修正が重ねられ、ひな型が古いまま残っていたため、ひな型から再生成すると機能が消える事故が起きた(2026-10-07)。修正はひな型へ入れて`node scripts/wild/build_wild_html.js`で再生成すること。
- **エンジンQ通知(◎)の成績**は別基準(上位10点・各100円)。WILDと並べて比べない。
- 長期の過去検証(オッズ履歴が無い期間)は各点100円均等。報告書には基準を必ず注記する。
- 回収率100%超を謳わない方針は変わらない。
- **gtoolsの的中画像・日報・分析・朝投稿は現在使っていない(2026-10-07、CEO確認)ため、回収率の基準そろえは行わない(変更しない)。** 将来使う場合は、先に次の問題を直すこと: 的中サマリー(【GARON 本日の結果】)は保存したログだけで的中率・回収率・投資→払戻を自動計算するため、結果が出てから的中したレースだけ保存すると、的中率100%・回収率が高く出てしまう(保存漏れで分母から外れた予想が数えられない)。外れも含めて全件保存するか、分母をシステムの目安に合わせる設計が必要。WILD画面の「的中画像」はレース単位の画像で、回収率・的中率の集計は載せていない。

## 共通認識: 信用・信頼の話は口に出さない(2026-10-22、CEO指示。Claude・Codex共通)

**信用・信頼に関すること(発信の見せ方、外れの扱い、読者・フォロワーとの関係など)は、CEOが担当する領域であり、Claude・Codexは、提案・助言・報告・注意書きの中で、一切口に出さない。** 言い換えて同じ趣旨を述べることもしない。数字の正確さに関する注記(仮想の数字であること、n<30は参考外、回収率100%超を謳わない等)は従来どおり書く。発信の運用の判断は、すべてCEOが行う。Claude・Codexは、頻度・数字・機能の材料だけを出す。

## GARONの理想の形(CEO明示、2026-10-17、共通認識)

**全文・整合性の注記・現状との差・検証の進め方は[reports/ideal_form_2026-10-17.md](reports/ideal_form_2026-10-17.md)。以後の検証・提案は、この理想に向かうものとして進める。**

CEOの言葉(原文): 通知S,A,B→的中率35%～45%、的中配当35倍～150倍、購入点数8点～12点、参入数(日)約12本 / 通知X→的中率20%~30%、的中配当100倍~250倍、購入点数12点、参入数(日)3~5本 / 通知S,A,B,X合計回収率90~110%

- 理想は、**8点の買い目で、少しでも高い回収率**。通知Xは、**的中率を理想の水準へ上げる**方向で検証する。
- X運用の役割: S,A,Bで的中を重ねて信頼を作り、メインは通知Xの大型配当の回収で話題性を作る。S,A,Bは8〜12点にして予想に乗りやすくする。
- 情報量=予想精度。**全項目(オリジナル展示以外)を約21.3万レースにそろえる**(進み具合は`reports/data_coverage_progress.html`、完了はntfy)。
- **エンジンの本番修正以外は、CEOの承認を待たず、検証をどんどん重ねる**(本番ロジック・恒久ルールの変更は従来どおり承認が必要)。
- COOの注記: 回収率=的中率×平均配当(倍)÷点数。理想の3つの数字は、そのままでは同時に成り立たない部分がある(整合案は`ideal_form`の記録を参照、CEO未確認)。
- **【2026-10-21、CEO承認「進めて」】アストラの報告(reports/codex_ideal_form_2026-10-20.md)を受け、目指す数字を現実に合わせて改訂した**: 本線(S/A/B)=12点・的中約40%・平均配当約24倍・約14本/日・回収約80%を土台、通知X=12点・的中7〜8%・平均約127倍・約3本/日。90〜110%は通常の期待値に置かない。市場に勝つ余地の探索は別枠で継続。着手順=①成功の定義と公開運用②参入条件③買い目構成④エンジン⑤事業評価(エンジン・買い目は、この順序が済むまで変えない)。詳細は[reports/ideal_form_2026-10-17.md](reports/ideal_form_2026-10-17.md)末尾。

## M2(現行×通知時点の市場): 並行比較(2026-11-03実装)と買い目の切替(2026-11-03 CEO承認、2026-11-04のレースから適用)

- **【2026-11-03、CEO指示「買い目切り替えて」】AIおすすめ12点を、M2の確率順に切り替えた(適用は2026-11-04のレースから)。** 実装: scripts/lib/m2_apply.js を scripts/wild_card.js のカード作成の最後に呼ぶ(失敗してもカードは現行のまま)。変わるもの: aiPick.lines(12点)・goseiOdds(新しい12点から再計算)・scenarios・points、各組の m2Pct(並べ替え専用)、画面のおまかせ案(wild_template.html の autoPlan が m2Pct 順)。**変えないもの: S/A/B/Xの判定(entry・lines13・xLines)、荒れ度、画面に出す確率(enginePct。M2の確率は表示しない)、M(中配当)の判定と買い目(現行の12点 aiPick.linesCur で判定し、M2を適用しない)、通知の対象と文面。** 現行の12点は aiPick.linesCur に残る。戻す条件はシャドーと同じ(オッズ欠損・Σ(1/オッズ)・エンジン確率の合計・取得が締切の2〜15分の外・パラメータ不読)。**即時に戻す: logs.m2_lines_disable というファイルを作る(次のカードから現行の買い目。ファイルを消すと再び適用)。** バックアップ: backups/m2_switch_20261103/(wild_card.js・wild_live.js・wild_template.html・garon_wild.html・m2_shadow_run.js)。注意: wild_tier_perf(S/A/Bなどの仮想成績)は aiPick.lines を数えるため、2026-11-04以降のカードはM2の12点で数える(それ以前は現行の12点)。成績を並べるときはこの切替日をまたぐことを注記する。
- 目的: 現行エンジンと『現行×通知時点の市場オッズ(M2)』を、同じレース・同じ判断時刻(カード作成時)で並行して記録し、前向きに比較する。M2の重み(a=0.5712, b=0.5569)と採用条件は凍結(scripts/m2_params_v1.json、reports/market_redesign_study_2026-11-03.md 第7節)。評価開始日は2026-11-04。変更が必要な場合はM2-v2として別ファイル・別の評価開始日にする。M2の確率はユーザー表示に使わない(displayAllowed=false。前向き標本で実際が予測の約1.2倍、現行エンジンも同程度で、原因は未確定)。
- 構成: scripts/m2_shadow_run.js(記録役。logs/wild/cards を読み取り専用で見て、判断台帳 logs/decision_ledger/日付.jsonl へ追記)/ scripts/m2_shadow_reconcile.js(確定結果と通知後オッズの追記、2日以上前の日の封印)/ scripts/m2_shadow_report.js(集計。reports/m2_shadow_report_日付.md)/ scripts/lib/m2_shadow.js・decision_ledger.js(部品)。通知処理(wild_scan.js・race_card.py・画面)は一切変更していない。依存の向きは一方向で、並行比較が失敗・停止しても通知には影響しない(tests/m2_shadow.test.jsで静的に確認)。
- 現行方式へ戻す条件(いずれか1つで、その判断のM2の列は現行と同じにして記録): params_unavailable / odds_missing(120通りがそろわない・null・NaN・0以下) / odds_sum_out_of_range(Σ(1/オッズ)が1.30〜1.40の外。実測1.334〜1.348) / engine_missing / engine_sum_out_of_range(99〜101の外) / timestamp_missing / odds_stale_or_early(締切までが2〜15分の外。評価は約6〜10分前) / non_finite。
- 夜の連絡: GARON_M2ShadowReconcile(23:45)が結果の照合・封印・集計のあと、scripts/m2_shadow_digest.js でntfyに1通(今日と累計の現行/M2の回収率・差・現行方式へ戻した件数)を送る。
- 稼働: タスク GARON_M2Shadow(毎日07:55)・GARON_M2ShadowReconcile(毎日23:45)は scripts/register_m2_shadow_tasks.ps1 を管理者PowerShellで実行して登録(2026-11-03時点で未登録)。停止: logs.m2_shadow_disable を作る / scripts/unregister_m2_shadow_tasks.ps1。台帳とログは削除しない。
- 試験: node tests/m2_apply.test.js(9項目。実カード154件で、変えないもの・Mの判定・画面のautoPlanとカードの12点の一致・戻す条件)、node tests/m2_shadow.test.js(23項目。JS版とPython版の一致、戻す条件、台帳の改ざん検出、実行体の統合、分離の静的確認)。

## ファイル構成と役割

- **sg_narutou.html** — 本番予想エンジン。BM抽出データを貼り付けてスコア計算・モード判定・買い目生成・X投稿文生成までを行う。Gemini API (`generativelanguage.googleapis.com`) を呼び出して展開コメントを生成する。
- **gtools.html** — 集計・分析ツール集。取込/分析/ログ/日報/朝投稿/的中画像などの複数タブを1ファイルに束ねたSPA。sg_narutou.htmlと同じ`localStorage`キー(`kyotei_v2`)を共有し、ベット記録・的中ログを読み書きする。
- **kyotei_backtest.html** — 夜間検証エンジン。終了レースの答え合わせ専用。本番(sg_narutou/gtools)とは完全に独立した`localStorage`キー(`kyotei_backtest_v1`)を使い、週間報告・的中率集計には一切混ざらない。プロンプトやスコア配分の検証用。
- **daikibo_archive.html** — 大規模検証アーカイブ。艇ごとの逃げ率・モーター・展示・直線・直前STなどの生データと結果をIndexedDB(`daikibo_archive_db`)にそのまま保存する専用ツール。スコア計算・モード判定・買い目生成は一切行わない(判定ロジックが変わっても過去データをそのまま再利用できるようにするための保管庫)。
- **daikibo_replay.html** — リプレイ検証。daikibo_archive.htmlでエクスポートしたJSONを読み込み、「今この瞬間の最新ロジック」(`calcAreScore`/`calcAreIndex`/`judgeMode`/`buildBetsProbabilistic`)を全件に通して、参入判定(ROI>=91・gap<10)を通過したレースだけを対象に3,000円均等回収配分でのROI・純損益を一括再計算する。**2026-08-18同期**: 長期間`SCORE_ENGINE_VERSION=5`のまま放置され、旧世代の買い目生成(`buildBetsNormal`/`buildBetsAre`、無条件全件ベット・1点100円モデル)を使い続けていたことが判明(GARON COMPANY構想レビュー時に発覚。過去の分析・判断に使われた形跡は無いことを確認済み)。sg_narutou.htmlから関数ソースを機械抽出して`SCORE_ENGINE_VERSION=7`へ更新し、実アーカイブ100件で本番判定エンジン(`entry-judgment.js`)と完全一致することを確認済み。
- **garon_gist_uploader.html** — 補助ツール。貼り付けたデータをGitHub Gistにアップロードし、Claudeとの会話にはURLだけ渡せるようにする(大きいデータをチャットに直接貼らずに済ませるため)。スコアロジックとは無関係で同期対象外。GitHubリポジトリ側では`garon gist uploader.html`(スペース区切り)という名前で置かれている。

## 重要アーキテクチャ: スコアロジックの手動複製

スコア計算・判定ロジック(`calcAreScore`, `calcAreIndex`, `judgeMode`, `buildBetsProbabilistic`, `parseData` など)は共通モジュール化されておらず、必要なファイルごとにコピー&ペーストで複製されている。買い目生成は`buildBetsProbabilistic`(確率ベース)に一本化されており、`buildBetsNigeNashi`は過去ログ互換確認用に残っているだけの未使用コード。

- `SCORE_ENGINE_VERSION`定数(2026-08-18時点で7)が **sg_narutou.html / gtools.html / kyotei_backtest.html / daikibo_replay.html** の4ファイルにそれぞれ独立して定義されている。**gtools.html内の`calcAreScore`等はどこからも呼ばれていない未使用コード**(GARON COMPANY構想レビュー時に発覚。バージョンが`5`のまま放置されていても実害は無いが、削除するかは別途判断)。
- daikibo_archive.html / daikibo_replay.html のスクリプト冒頭には「kyotei_backtest.htmlから流用（改変なし。必ず同期させること）」という明示コメントがある。
- ロジックを変更する場合は、影響する全ファイルに同じ変更を手動で反映し、`SCORE_ENGINE_VERSION`をインクリメントすること。1ファイルだけ直して終わりにしない。どのファイルが同期対象かは変更前に確認する。
- `tests/score_engine.regression.test.js`(下記参照)がsg_narutou.htmlから対象関数を毎回読み込んで実行するため、ロジック変更後は必ずこれも実行して意図した差分だけになっているか確認する。

## ストレージキー(localStorage / IndexedDB)

系統ごとにストレージが分離されている。新しいキーを追加するときは、どの系統のデータかを意識し、系統をまたいで混ざらないようにする。

| キー | 用途 | 使用ファイル |
|---|---|---|
| `kyotei_v2` | 本番のベット・結果ログ本体 | sg_narutou.html, gtools.html(共有) |
| `kyotei_gemini_key` | Gemini APIキー(クライアント側平文保存) | sg_narutou.html **のみ**(2026-08-19、監査部隊が発見: gtools.htmlの朝投稿機能`saveOhayoKey()`/`generateOhayo()`は別キー`gemini_key`を使用しており、sg_narutou.html側のキーは引き継がれない。フォールバックなし。旧記載「sg_narutou.html, gtools.html」は誤り) |
| `sg_venue` / `sg_racenum` / `sg_raceType` | 入力フォームの直近値保持 | sg_narutou.html |
| `kyotei_backtest_v1` | 夜間検証エンジン専用ログ(本番とは別領域) | kyotei_backtest.html |
| `daikibo_archive_db` (IndexedDB) | 大規模アーカイブの生データ保存先 | daikibo_archive.html |
| `garon_gist_sync_token` | Gist自動同期用GitHubトークン(クライアント側平文保存、`gist`スコープのみ) | gtools.html |
| `garon_gist_sync_id` | 自動同期先のPrivate Gist ID(初回同期時に自動作成・保存) | gtools.html |

## 開発コマンド

ビルド・lintの仕組みは無い。

- **動作確認**: 対象のHTMLファイルをブラウザで直接開く(ローカルファイル、または`npx serve .`等の簡易サーバー)。
- **構文確認**: JSは`<script>`タグ内にHTMLと混在しているため、`node --check`をHTMLファイルに直接実行することはできない。`<script>`内容を一時ファイルへ抜き出してから確認する。例:
  ```
  node -e "const fs=require('fs');const html=fs.readFileSync('sg_narutou.html','utf8');const m=[...html.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)];fs.writeFileSync('_check.js', m.map(x=>x[1]).join('\n;\n'));"
  node --check _check.js
  ```
- **回帰テスト**: `node tests/score_engine.regression.test.js` — sg_narutou.htmlから`calcAreScore`/`calcAreIndex`/`judgeMode`/`buildBetsProbabilistic`等を直接抜き出して実行し、実際のレースデータ(三国9R・平和島12R、`tests/fixtures/`)に対する出力を`tests/golden/`のゴールデン値と比較する。ロジックを意図的に変更した後は`--update-golden`でゴールデン値を更新すること。`parseData()`はテスト対象外(理由はテストファイル冒頭のコメント参照)。

## データ収集(scripts/)

**配当抽出のブックマークレット(CEOが手動で使う、2026-10-14記録)**: [PAYOUT_EXTRACT_BM.txt](PAYOUT_EXTRACT_BM.txt)(元の1行。読みやすく復号した版は[scripts/bm/payout_extract_bm.decoded.js](scripts/bm/payout_extract_bm.decoded.js))。公式サイト(boatrace.jp)の**払戻金一覧ページ**(`/owpc/pc/race/pay?hd=YYYYMMDD`)でCEOが実行すると、ページ内の表から全場・全Rの3連単の組番と払戻を読み取り、`[{v:会場,r:'7R',c:'1-2-3',p:'¥1,680',d:'2026-10-14'}]`のJSONをクリップボードへコピーする(外部通信なし、DOMを読むだけ)。コピーしたJSONを**gtools.htmlの配当貼り付け欄(`#pay-paste`)**へ貼ると、ログの配当が反映される。自動化(夜間バックフィル `backfill_official_results.js`・払戻金一覧の自動取得 `fetch_daily_payouts.js`)とは別系統で、**CEOの手動の補助手段**。配当・払戻の話が出たら、まずこのBMとgtoolsの貼り付け欄の流れを前提に考える(CEOに何度も説明させない)。

`scripts/collect_playwright.js` — kyoteibiyori.comのBMデータを半自動収集するPlaywrightスクリプト。元は`garon_multiwin_full_auto.txt`というブックマークレット(iPhone Safari用)で、そのDOM操作ロジックを移植したもの。完全無人のスケジュール実行ではなく、ターミナルからコマンドを1つ叩いて実行する運用。

- `npm install` (playwrightがこのプロジェクト初のnpm依存。`package.json`/`node_modules`が生成される)
- `npx playwright install chromium` (初回のみ、ブラウザバイナリのダウンロード)
- 実行例: `node scripts/collect_playwright.js --venue=桐生 --races=3`(小規模テスト用。`--venue`省略で全会場、`--races`省略で12R全部)
- `--motor`でモーター履歴収集(最も重い処理)をオプトインで追加、`--headless`で画面非表示実行
- `--date=YYYYMMDD`で過去日付の収集も可能(`--venue`省略で全会場を自動検出)。2026-08-15確認: race_shusso.phpは過去日付でも基本情報/枠別勝率/今節成績/直前情報/モータ情報/STズレ/オッズが当時のまま全て残っている。会場一覧は`schedule/kaisai_today.php`が内部で叩いているAJAX API(`schedule/request_kaisak_ctrl.php`、POST `data={"hiduke":"YYYYMMDD","place_no":0,"sort_select":0}`)を直接呼んで取得しており、トップページのHTML抽出(今日専用)と並ぶ2つ目の会場検出経路になっている(今日分で両方式の結果が完全一致することを確認済み)
- 保存先は`daikibo_archive_YYYY-MM-DD.json`(既存の手動収集と同一フォーマット)。同日ファイルが既にある場合、会場+レース番号が重複するレースは自動スキップ(再開安全)
- **既知の制限**: 「欠場選手あり」レースは、展示タイム・直前STが0のまま取得されることがある(2026-08-15確認、平和島9R・住之江10Rで再現)。欠場によりページのタブ構造が通常と異なり、`browser-scan.browser.js`のキーワード一致スキャンが対応できていないため。同じレースを再収集しても直らない(タイミングの問題ではなく構造的な問題)。oddsMapの件数が通常の120通りより少ない(欠場艇の分、組み合わせが減る)ことがこのケースの目印になる。
- **解決済み(2026-08-16)**: Playwright自動収集分(`resulted:false`のまま着順・配当が未入力になる問題)は`scripts/backfill_official_results.js`で解消した。公式サイト(boatrace.jp)の結果ページ(`https://www.boatrace.jp/owpc/pc/race/raceresult?rno=X&jcd=Y&hd=Z`。会場コードは`sg_narutou.html`の`OFFICIAL_VENUE_CODE`をその場で抽出して使う。kyoteibiyori.comとは別ドメインでブロックの影響を受けない)から着順(chakuju)・3連単払戻(payout)を取得し、`resulted:true`として書き戻す。`--auto --max-days=N`で「resulted:falseが残っている過去日付を古い順にN件」自動検出でき、`scripts/run_nightly_backfill.cmd`経由でタスクスケジューラが毎晩22:15に2日分ずつ自動実行する(下記「無人運用インフラ」参照)。**既知の制約**: 全艇フライング等で「レース不成立」(公式サイト側にも着順が存在しない)のレースは`resulted:false`のまま残り続ける。バグではなく実データの制約(2026-08-07大村1R・2026-08-08戸田8Rで確認済み)。**修正済み(2026-08-21)**: 当初「無害だが数秒分の無駄なリクエストが発生するだけ」と想定していたが、実際には`discoverAutoDates()`が「未解決日を古い順にN件」選ぶ仕様のため、恒久未解決の2026-08-07・08-08が毎晩固定で選ばれ続け、後続の未解決日(2026-08-09の105件!)に11日間一度も順番が回らないという実害があった(渋滞の先頭車両状態)。`PERMANENTLY_UNRESOLVABLE`配列(会場+レース番号を手動登録)で自動検出の候補から除外するよう修正し、8/9・8/15分をバックフィル済み。新しく同種の「レース不成立」が見つかった場合はこの配列に追記する。
- `scripts/collect_batch.js` — 複数日をまとめて連続実行するバッチスクリプト。1日ごとに`collect_playwright.js`を`--date`違いで順次呼び出し、ある日が失敗しても止まらず次の日へ進む。最後に日ごとのサマリー(追加/スキップ/失敗件数)を一覧表示する。
- `scripts/lib/browser-scan.browser.js` — ブックマークレットのスキャン関数群をほぼそのまま移植したブラウザコンテキスト側スクリプト。`context.addInitScript()`で毎回のページ遷移時に自動注入される
- `scripts/lib/extract-parse-data.js` — **daikibo_archive.html**から`parseData`/`parseMotorHistory`/`extractOddsMap`を直接抜き出して実行するヘルパー(tests/lib/extract-score-engine.jsと同じ「本体を毎回読みに行く」方式)。sg_narutou.html側のparseData()ではなくdaikibo_archive.html側を使う理由: 実際のアーカイブのoddsMap/motorHistoryはdaikibo_archive.html独自のparseData()(末尾でparseMotorHistory()/extractOddsMap()を呼ぶ)で作られているため
- **既知の制約**: daikibo_archive.html側のparseData()は開催日目・レース種別(day/raceCategory)をメタ行から読み取っていない。収集スクリプト側でどれだけ正確に収集しても、この値はアーカイブJSONには保存されない(既存の手動運用と同じ挙動を踏襲)

## 無人運用インフラ(2026-08-16〜)

Windowsタスクスケジューラに13タスク(日次9・週次1・オンデマンド専用2)を登録している(`scripts/setup_scheduled_tasks.ps1`で再登録・設定変更可能。冪等)。あわせてスリープ・休止状態はAC/バッテリー両方で恒久的に無効化済み(`powercfg /change standby-timeout-* 0` / `hibernate-timeout-* 0`)、Windows Updateのアクティブ時間は7:00〜22:00に固定済み(稼働時間帯中の強制再起動を防止)。

**2026-08-17更新: 全タスクをS4Uログオン方式に変更**。従来のInteractiveToken(対話ログオン必須)だと、毎晩の自動再起動(`GARON_NightlyReboot`)後に誰もサインインしない限りどのタスクも動かなくなってしまうため、パスワード保存不要で「サインインの有無を問わず実行」できるS4Uに切り替えた(自動サインオン設定は不使用)。`GARON_NightlyReboot`本体と、オンデマンド専用の`GARON_EmergencyStop`/`GARON_ResumeAutomation`はRunLevel=Highest(shutdown /rやタスク無効化に管理者権限が要るため、登録時点で昇格を確定させ、実行時にUACを出さない設計)。

**インシデント記録(2026-08-17 22:10)**: `GARON_EmergencyStop`が原因不明のまま作動し、全13タスクが無効化された。原因究明の過程で`Microsoft-Windows-TaskScheduler/Operational`イベントログが既定で無効になっていたことが判明し、2026-08-18に一度有効化したが、**2026-08-19の監査部隊による調査で、実際には夜間バッチ(NightlyDiagnosis/DataQualityScan/ArchiveBackup/NightlyGitCommit/UpdateDashboard等)のLastRunTimeが2026-08-16で止まったまま、NightlyBackfill/NightlyRebootは一度も実行履歴が無い(未実行)状態が2026-08-19の対応まで続いていたことが判明した。**つまり「発見・手動復旧は2026-08-18」という当初の記載は不正確で、実質的な全面復旧は2026-08-19(全13タスクの再有効化・setup_scheduled_tasks.ps1再登録・ウォッチドッグ修正)まで及んでいた。発火元(手動クリックか他要因か)は特定できないまま。次回同種の事象が起きた際は、有効化済みの`Microsoft-Windows-TaskScheduler/Operational`ログに加え、**セッション開始時のチェック順序に「13タスクの有効化状態確認」を追加済み**(下記参照)なので早期発見できる見込み。

| タスク名 | 起動時刻 | 実行スクリプト | 内容 |
|---|---|---|---|
| `GARON_FieldBackfillBatch` | 毎日7:00(2026-09-02追加、RealtimeScreeningの前) | `scripts/run_field_backfill_batch.js --hours=20`(`run_field_backfill_batch.cmd`経由) | 過去日付の`daikibo_archive_*.json`のうちboats未マージ・オッズ欠損が残っている日を、`backfill_missing_fields.js`(kyoteibiyori.comの過去日付ページから再収集)で1日ずつ処理する。従来は雄大さんが気づいた時に手動起動する設計だった(CEOの「稼働時間は段階的に伸ばす、20時間→様子見→22時間→24時間」という方針で、意図的に手動運用にしていた)。**2026-09-02、CEO指示によりタスク化**。固定間隔(4分、2026-08-30のブロック解除後テストで完走した唯一の実測安全値)で、稼働予算20時間に達するか、サイトブロック検知・子プロセス異常終了のいずれかが起きると即座にバッチ全体を停止する(ブロック中に次の日へ進まない設計、`collect_batch.js`とは異なる)。日の途中で予算切れになっても打ち切らず、次回起動時にその日の続きから自動再開する。二重起動防止はPID生死確認ロック(`logs/.field_backfill_batch.lock`)。**2026-09-02、登録完了**: 非管理者セッションでの初回登録は権限不足で失敗したため、雄大さんに管理者権限セッションから`setup_scheduled_tasks.ps1`を実行してもらった。1回目は`RestartCount 0`が原因でタスクXMLが不正になり(`Register-ScheduledTask`がHRESULT 0x80041319で失敗)、`Register-GaronTask`共有関数を使う全18タスクの登録がまとめて失敗する事故が発生(スクリプト側の不具合、実行後に発覚・即修正)。`RestartCount`を1(30分後に1回だけ再試行)に変更して再実行し、全18タスク登録成功・`GARON_FieldBackfillBatch`もState=Ready・トリガー毎日07:00で確認済み。 |
| `GARON_RealtimeScreening` | 毎日8:00(2026-08-16、モーニング開催の1R締切8:32等に対応するため10:00→8:00に変更) | `scripts/realtime_screening.js`(`run_realtime_screening.cmd`経由) | T-10到達レースの抽出・参入判定・ntfy通知。稼働時間帯(8時台〜21時台)を過ぎるとプロセス自身が日次サマリー通知を送って終了する(タスクスケジューラは起動と失敗時再起動〈2分間隔・最大999回〉のみ担当)。抽出/判定が連続5件失敗するとntfyで異常アラートを送る(ただしkyoteibiyori.comへのスケジュール取得自体が失敗するケースはこのアラート対象外。サイトブロック監視は`GARON_SiteBlockMonitor`が別途担当)。判定結果は`logs/race_judgments_YYYY-MM-DD.json`に構造化保存する(`GARON_DraftSkipReason`が読む)。**2026-08-17追加**: `GARON_SiteBlockMonitor`が書く`logs/.site_block_state.json`を毎ループ読み、ブロック中(かつ直近20分以内に確認済み=状態が新しい)と分かっている間はkyoteibiyori.comへの実リクエスト自体をスキップして待機する。状態が無い/壊れている/20分以上古い(監視タスク停止の疑い)場合は信用せず通常通り自分でポーリングを試みる(安全側に倒す設計)。ブロック解除検知後は次のループ(最大4分後)で自動的に通常監視を再開する。**2026-08-21追加**: T-10抽出データを`daikibo_archive_YYYY-MM-DD.json`(当日分)へも保存する「相乗り」を実装(`scripts/lib/archive-entry.js`、`collect_playwright.js`とエントリ組み立てロジックを共有)。参入判定用に取得済みのデータを再利用するだけで**追加のkyoteibiyori.comリクエストは発生しない**。resulted/chakuju/payoutは未確定のまま保存し、夜間の`GARON_NightlyBackfill`が後から埋める。自宅Wi-Fiのブロックが続いている間、`collect_playwright.js`による別途の過去データ収集を行わずに済ませる目的(雄大さんの希望、テザリング経由のアクセス機会を極力RealtimeScreeningの本来業務に絞る)。ただしT-10に到達したレースしか捕捉できない(締切前中止等は取れない)ため、collect_playwright.jsに比べて抜けが出やすい。抜けの確認は`GARON_DataQualityScan`に委ねる。**2026-09-14追加(CEO指示「判定証拠の即時永続化」)**: `scripts/lib/realtime_event_store.js`(新規)により、評価した全レース(参入・見送り問わず)の判定内容(ルート・pEscape・買い目・1点ごとの金額・合計投資額等)を、判定確定直後に`logs/realtime_screening_events_YYYY-MM-DD.jsonl`(1行1イベントの追記専用JSONL、書き込みごとにfsync)へ保存するようにした。既存の`race_judgments_YYYY-MM-DD.json`(1日1回まとめ書き、買い目自体は含まない)・`.notified_races_YYYY-MM-DD.json`(二重送信防止専用)はいずれも変更・置き換えしていない(併存)。eventIdは判定結果(レースID・入力ハッシュ・買い目等)から決定論的に導出し現在時刻を含まないため、再起動後に同一判定を再評価しても重複保存されない。永続化に失敗した場合はそのレースの通知を見送り、ntfyで異常アラートを送る(証拠を失ったまま通知だけ進めない設計)。通知送信が成功した場合のみ、参照先の判定イベントIDを持つ`notification_sent`イベントを追記する。目的はレース結果確定後に仮想的中率・ROIを買い目単位で再計算できるようにすること(2026-09-14時点でこのJSONLを読む集計スクリプトはまだ無い、次の課題)。 |
| `GARON_DraftSkipReason` | 毎日22:05(realtime_screening終了直後) | `scripts/draft_skip_reason.js`(`run_draft_skip_reason.cmd`経由) | その日1件も参戦しなかった(評価はしたが全件見送り)場合のみ、見送り理由の内訳(僅差/推定ROI不足の件数)をまとめた投稿下書き`reports/skip_reason_YYYY-MM-DD.md`を生成。文面はsg_narutou.htmlのX投稿の流儀(「G.」署名)に合わせた下書きであり、投稿前に必ず内容を確認すること。 |
| `GARON_NightlyBackfill` | 毎日22:15 | `scripts/backfill_official_results.js --auto --write`(`run_nightly_backfill.cmd`経由) | `daikibo_archive`の`resulted:false`が残っている過去日付を古い順に2日分ずつ自動バックフィル。 |
| `GARON_NightlyDiagnosis` | 毎日22:45 | `scripts/fetch_gist_log.js`→`scripts/nightly_diagnosis.js`(`run_nightly_diagnosis.cmd`経由) | 本体の前に`scripts/fetch_gist_log.js`を実行し、gtools実績ログ(下記「gtools実績ログのGist自動同期」参照)を`logs/gtools_actual_log.json`へ取得(未設定なら黙ってスキップ、診断本体は止めない)。`tests/weighted_optimization_search.js`の計算ロジック(3,000円均等回収配分・held-out検証)を再利用し、sg_narutou.htmlから動的取得した現行本番閾値の全期間/held-out成績を前回スナップショット(`reports/.diagnosis_snapshot.json`)と比較。純損益の黒字/赤字反転・ROIが2pt以上変動・本番閾値変更・前回レポートから7日以上経過のいずれかに該当した時だけ`reports/proposal_YYYY-MM-DD.md`を生成する。レポート生成時は`scripts/motor_correlation_analysis.js`(下記)のモーター成績相関セクションと、gtools実績データとの比較セクションも自動的に含める。 |
| `GARON_UpdateDashboard` | 毎日22:50 | `scripts/update_dashboard.js`(`run_update_dashboard.cmd`経由) | 現行本番閾値での「実際に参入していたら」の日別収支を累積し、`reports/dashboard.html`(累積純損益・累積的中率の推移グラフ、vanilla JS・外部フレームワーク不使用の静的HTML)を毎晩無条件で更新する。 |
| `GARON_DataQualityScan` | 毎日23:00(バックフィル後) | `scripts/data_quality_scan.js`(`run_data_quality_scan.cmd`経由) | `daikibo_archive`全体を既知パターンでスキャン(boats欠損/`isJogai`による欠場検知/oddsMap不足/resulted不整合/3日以上未バックフィル放置/重複エントリ)。検出時のみ`reports/data_quality_YYYY-MM-DD.md`を生成しntfy通知。**注意**: 展示タイム・直前STが0という条件だけでは欠場を判定しない(2026-08-16調査で全体の約24%が該当する誤検知だらけの指標と判明したため)。データに既にある`isJogai`フラグを直接見る。 |
| `GARON_ArchiveBackup` | 毎日23:15 | `scripts/backup_archive.js`(`run_backup_archive.cmd`経由) | `daikibo_archive_*.json`を`C:\garon_backup\daikibo_archive\`へミラーコピー(差分のみ)。物理的な別ドライブが無いため、C内の別フォルダを保存先としている(2026-08-16、雄大さん了承済み。誤削除・誤上書き対策であり、Cドライブ自体の障害には非対応)。 |
| `GARON_NightlyGitCommit` | 毎日23:30(最後) | `scripts/nightly_git_commit.js`(`run_nightly_git_commit.cmd`経由) | CLAUDE.md・`tests/`・6つのHTMLツール(スペース区切りへリネーム)を`C:\garon\gt-eng-7k3xq2`へコピーし、変更があればそのリポジトリでローカルcommitのみ行う(pushは一切しない。手動で確認してからpushする運用を維持)。`scripts/`はリポジトリに存在しないため同期対象外(追加するかは別途判断)。リポジトリのgit設定は2026-08-16よりローカルで`user.name=GARON`に変更済み(以前の履歴書き換えと整合させるため)。 |
| `GARON_NightlyReboot` | 毎日03:00(git commitの後、翌8:00のRealtimeScreeningまで十分な余裕を確保) | `scripts/run_nightly_reboot.cmd`(`shutdown /r /t 60`) | 24時間稼働の安定性のためPCを毎晩自動再起動する(2026-08-17追加)。S4Uログオンのため、再起動後に誰もサインインしなくても他の全タスクは通常通り動く。`GARON_SiteBlockMonitor`のダウンタイムは再起動所要時間(数分程度)のみ。 |
| `GARON_SiteBlockMonitor` | 毎日0:05から15分間隔で終日反復 | `scripts/monitor_site_block.js`(`run_site_block_monitor.cmd`経由) | kyoteibiyori.comへの軽量な疎通確認(realtime_screening.jsと同じAPIエンドポイント)。状態は`logs/.site_block_state.json`に保存し、「ブロック中→到達可能」に変化した瞬間だけntfy通知する(逆方向は通知せずログのみ)。稼働時間帯に縛られず終日動くため、夜間にブロックが解けても気づける。 |
| `GARON_NtfyHealthCheck` | 毎週月曜7:30(週次、8:00の稼働開始前) | `scripts/ntfy_health_check.js`(`run_ntfy_health_check.cmd`経由) | ntfy疎通確認専用の軽量テスト通知を1件送るだけ(2026-08-17追加)。トピック誤設定・ntfy.sh側の障害・スマホ側の購読解除などを、実際のレース判断に影響する前に検知する目的。 |
| `GARON_CodexDailyResearch` | **実際は毎日00:15(2026-09-01判明、意図は06:00)** | `scripts/run_codex_daily_research.js`(`run_codex_daily_research.cmd`経由) | Codex CLIを非対話モード(`codex exec --sandbox workspace-write`)で起動し、GARON RESEARCH OS(平時モード、`AGENTS_RESEARCH.md`)の日次発想生成を行う。プロンプトは`scripts/codex_daily_research_prompt.txt`(タスク定義には埋め込まない)。実行状態は`logs/codex_daily_research_state.json`(機械可読)・`logs/codex_daily_research.log`(生ログ)に記録し、失敗時のみntfy通知。二重起動防止はPID生死確認ロック(`logs/.codex_daily_research.lock`)。**登録済み(2026-09-01確認)だが2点の設定ズレが判明**: ①起動時刻が00:15になっている(意図は06:00) ②ログオン方式がInteractive(他15タスクは全てS4U=無人ログオン不要)。無人運用の信頼性に関わる問題だが、2026-09-01時点でCEO判断により修正は見送り、`setup_scheduled_tasks.ps1`側の登録定義修正が今後の対応候補として残っている。**2026-09-01追加**: 実行成功後、`scripts/research_os_ingest_codex.js`を自動呼び出しし、生成された`codex_research_ideas_*.md`の「## 研究課題N」をGARON RESEARCH OSタスク(`research_os/tasks/`、NEW状態)へ変換する(Codex→Claudeの往路自動化、詳細は「GARON RESEARCH OS」節参照)。同日、2つの不具合を修正済み: (a) 「今日の日付」をUTCで計算していたため日本時間0時台の実行で1日ズレて成功を失敗と誤判定するバグ(JST基準の`todayStrJST()`に統一)、(b) 別途、Codex CLI自体の内部エラー(`Failed to create unified exec process: timed out...`)による実行失敗が8/31午後に5回中4回発生(Codex側の問題でこちらのコードでは直接対処不可、現状はリトライ頼み)。 |

各タスクのログは`C:\garon\logs\`配下(タスク名に対応する`*.log`、追記式)。

**公式の日次収集(2026-10-22新設、CEO指示「漏れている情報を取得して日々更新」)**: タスク`GARON_CollectOfficialDaily`(毎日03:30、予算3.5時間、`scripts/run_collect_official_daily.cmd`→`scripts/collect_official_daily.js`、登録は`scripts/register_collect_official_daily_task.ps1`、CEOが管理者PowerShellで登録済み)。公式(boatrace.jp)の直前情報(チルト角・プロペラ/部品交換・調整重量・体重・スタート展示の進入とST・気温/水温/風/波/天候)と開催情報(開催格SG/G1/G2/G3/一般・開催名・開催日目)を、全レース分保存する(DB本体は展示のチルト等が約2%、スタ展0%、開催格が全件空だったための補完)。昨日分を最優先、予算が余れば過去へ新しい順にさかのぼって未取得の日を埋める。公式のみ・同時1件・3秒間隔・403/429で即停止・失敗はntfy通知。保存先`research/official_daily/YYYY-MM-DD.json`、状態`logs/collect_official_daily_state.json`。夜の報告(ntfy)に進み具合と「昨日分が未保存」の警告が入る。展示タイム(10/18〜10/22の354件)は公式と全件一致を確認済み。**未対応**: 潮位(公式レースページに無い、別ソース要)、オリジナル展示(直線・1周・回り足)の毎日自動化(外部サイトで過去に429、CEO確認待ち)。

**オリジナル展示の日次収集(2026-10-22新設、CEO指示「オリジナル展示の自動化を進めて」)**: タスク`GARON_CollectOriginalExhibit`(毎日04:00、`scripts/run_collect_original_exhibit_daily.cmd`→`scripts/collect_original_exhibit_daily.js`、登録は`scripts/register_collect_original_exhibit_task.ps1`、CEOが管理者PowerShellで登録)。外部サイト(boaters-boatrace.com、CEOが2026-10-15に手動収集を了承した取得元)の公開ページから、1周・回り足・直線・展示タイムを全場分保存する。昨日分を最優先、上限が余れば過去(2025-04-15まで)へさかのぼって未取得の日を埋める。既存の手動収集(`research/exhibit_borders_20261015/boaters_*.json`)のレースは取り直さない。**同時1件・2.5秒間隔・1回3,000ページまで・403/429で即停止して24時間は再開しない(冷却、ntfy通知)**(2026-10-16に1.0秒間隔で約1.5万ページ続けて429となった反省)。保存先`research/original_exhibit_daily/YYYY-MM-DD.json`、状態`logs/collect_original_exhibit_state.json`。パーサーは、手動収集の記録(唐津2026-10-12 12R)と6艇の全項目が完全一致することを確認済み。1周が「-」(取れない日)は欠損のまま保存する。夜の報告(ntfy)に進み具合が入る。

**オンデマンド専用タスク(トリガー無し。デスクトップショートカットから起動、2026-08-17追加)**:

| タスク名 | 起動方法 | 内容 |
|---|---|---|
| `GARON_EmergencyStop` | デスクトップの`GARON_緊急停止.lnk`をダブルクリック(`schtasks /run /tn GARON_EmergencyStop`) | `GARON_*`全13タスクを無効化(削除ではない)し、`C:\garon\scripts`配下のnode.exeプロセスを終了する。`scripts/emergency_stop.ps1`。 |
| `GARON_ResumeAutomation` | デスクトップの`GARON_再開.lnk`をダブルクリック(`schtasks /run /tn GARON_ResumeAutomation`) | 全タスクを再有効化し、`GARON_SiteBlockMonitor`を即時起動(稼働時間帯内なら`GARON_RealtimeScreening`も即時起動)。`scripts/resume_automation.ps1`。 |

## GARON R07リアルタイム実践共有MVP(2026-09-14夜実装、2026-09-15受入監査で恒久修正)

R07の全参入通知・ユーザーの実践参入/明示的見送り/未確認・公式結果/確定配当を分離して記録し、iPhoneから実践入力ができ、結果確定後に仮想成績と実践成績を比較(回避できた損失・逃した利益・ROI増減)できる仕組み。**2026-09-15時点で実ntfy送信・実サイト取得・実AI呼出・Tailscale接続を伴う実通信試験は未実施(fixtureテストのみ完了)。コードは有効化されていない(サーバー起動・タスク登録は未実施)。**

- **既存Bridge(garon_ai_bridge_v1、WSL2内・127.0.0.1限定・AI案件承認/本番デプロイ可否を扱う機微API)とは完全に別プロセス・別ポート・別保存領域**として分離実装(CEO確認済み)。`garon_ai_bridge_v1/src/server.js`は無変更。
- `scripts/lib/jst_time.js`(2026-09-15新規) — OSのタイムゾーン設定に依存しないJST日付/時刻計算(UTCエポック+9時間固定オフセット)。race_ops関連の全ファイルがこれを使う。TZ環境変数を変えた子プロセスで検証済み(`tests/race_ops_jst_time.regression.test.js`)。
- `scripts/lib/race_ops_event_store.js` — `logs/race_ops_events_YYYY-MM-DD.jsonl`(追記専用、既存`logs/realtime_screening_events_*.jsonl`とは別ファイル・無変更)へ7種のイベント(`notification_opened`/`user_entry_recorded`/`user_skip_recorded`/`result_confirmed`/`result_void`/`result_fetch_failed`/`result_correction`)を保存する。**2026-09-15修正**: `user_entry_recorded`は合計投資額の申告(旧`investmentAmount`)ではなく、R07推奨買い目1点ごとの実購入額(`actualBets`、`validateAndNormalizeActualBets()`で推奨買い目との過不足・重複・形式・100円単位・上限額を厳格検証)を必須にし、`totalInvestment`は常にサーバー側で買い目別金額から再計算する(申告値は信用しない)。
- `scripts/lib/race_ops_result_fetch.js` — `scripts/backfill_official_results.js`の`module.exports`(`require.main===module`ガード済み)を再利用し、daikibo_archiveへは一切書き込まずに1レース分の結果だけを取得する。**2026-09-15追加**: `fetchResultPage`に取得タイムアウト(既定20秒、race_ops経由は15秒)を追加(`AbortController`)。日付/時刻計算は`jst_time.js`のJST固定ロジックに統一。
- `scripts/race_ops_server.js` — Windowsネイティブ(WSL2非経由)の常駐HTTPサーバ、ポート既定47871、アプリ側トークン無し(Tailscale Serveのtailnet到達性のみがアクセス制御)。**2026-09-15修正**: ①`GET /race`は一切書き込みを行わない(開封記録は新設の`POST /race/open`という明示操作でのみ行う。通知プレビュー・Safariプリフェッチでの誤記録を防止) ②`GET /race`・`POST /race/action`・`POST /race/open`は`raceId`+`judgmentEventId`の組を必須にし、judgmentEventIdの実在・raceIdとの一致・対応する`notification_sent`の実在をすべて検証する ③POST系は`Content-Type: application/json`必須(CORSのpreflight機構によりブラウザ経由のクロスオリジンPOSTを構造的に阻止するCSRF対策)+Origin検証を追加 ④実践参入はR07推奨買い目を編集可能な形で初期表示し、`actualBets`配列で送信する ⑤起動時にPIDロック(`logs/.race_ops_server.lock`)で多重起動を防止。
- `scripts/race_ops_result_updater.js`(2026-09-15新設) — 通知済みレースの締切後、公式結果を安全な間隔で自動取得し続ける常駐プロセス(23:05の夜間集計だけでは「随時反映」の要件を満たさないため新設)。締切からの最低待機時間(既定8分)・取得失敗後のバックオフ(既定10分)・確定済み結果の再チェック間隔(既定30分、かつ確定から6時間以内のみ)により、同時取得数=1件・サイト負荷抑制を両立する。`scripts/lib/race_ops_result_fetch.js`のタイムアウトをそのまま使う。PIDロック(`logs/.race_ops_result_updater.lock`)で多重起動を防止。
- `scripts/race_ops_analysis.js` — **2026-09-15修正**: ①母集団を「`entered:true`」だけでなく「対応する`notification_sent`が実在する判定」に限定し、`raceId`単位ではなく`judgmentEventId`単位で扱う(同一レースへの再判定・再通知があっても取り違えない) ②実践成績は`computeActualNetFromBets()`で買い目別実購入額から実額計算する(旧`computeApproxActualNet()`は投資額フィールドが欠落しROIが常にnullになるバグがあったため廃止) ③的中買い目があるのに払戻金額の解析に失敗した場合は0円(不的中)扱いにせず「未解決」として集計から除外し件数のみ報告する ④結果訂正: 確定から6時間以内に限り再取得を許し、内容が変われば旧イベントを保持したまま`result_correction`を追記する(`fetchAndRecordResult()`)。
- `scripts/realtime_screening.js` — 通知直前、`.env`の`RACE_OPS_PUBLIC_BASE_URL`が設定されている場合のみntfy通知にClickヘッダーを付与。**2026-09-15修正**: URLに`raceId`だけでなく`judgmentEventId`も含める(表示・操作対象を一意に固定するため)。未設定の間は何もしない(2026-09-15時点では未設定、実質no-op)。
- `gtools_bridge_local.html`(PC専用file://ページ、iPhoneから到達不可) — 「📅 今日の運用分析プリセットを適用」ボタン。inputPathsは固定リストのみ(自由入力不可)。
- **タスク登録の分離(2026-09-15、受入監査指摘)**: `scripts/setup_scheduled_tasks.ps1`(既存18〜20タスクを丸ごと再登録する共有スクリプト)からRaceOpsタスクの定義を完全に除去し、`scripts/register_race_ops_tasks.ps1`/`scripts/unregister_race_ops_tasks.ps1`/`scripts/status_race_ops_tasks.ps1`という専用スクリプト群へ分離した(`GARON_RaceOpsServer`・`GARON_RaceOpsResultUpdater`・`GARON_RaceOpsNightlyAnalysis`の3タスクのみを対象にし、既存タスクには一切触れない。`tests/race_ops_task_isolation.regression.test.js`で静的に検証済み)。実行対応の`.cmd`: `run_race_ops_server.cmd`/`run_race_ops_result_updater.cmd`/`run_race_ops_analysis.cmd`。**いずれも未登録**(管理者権限セッションでの実行が必要、`GARON_FieldBackfillBatch`と同じ前例)。
- **未完了(雄大さんご自身の作業が必要)**: ①Tailscaleを本PC・iPhoneへインストールしログイン ②`tailscale serve`で`race_ops_server.js`(ポート47871)を公開しtailnet URLを`.env`の`RACE_OPS_PUBLIC_BASE_URL`へ設定 ③管理者権限セッションから`scripts/register_race_ops_tasks.ps1`を実行し上記3タスクを登録。これらが完了するまでiPhoneからの実践入力・通知タップ・結果の自動反映は機能しない(コード自体はテスト済みで、この3点が揃い次第動作する設計)。
- **2026-09-15、2回目の受入監査で恒久修正した2点**:
  1. 「リアルタイム結果が画面に反映されていない」— `scripts/race_ops_server.js`のGET `/race`は、その場で`resolveCurrentResult`/`computeVirtualNet`/`computeActualNetFromBets`(いずれも`race_ops_analysis.js`、読み取り専用)を呼び、公式着順・配当・仮想成績(的中/不的中・投資・払戻・純損益)・実践参入済みなら実践成績も表示するようにした。結果未確定時は損失扱いせず「結果未確定」と表示する(推測しない)。一覧画面にも結果状態バッジを追加。GET `/summary`は23:05生成の静的JSONを読むのをやめ、`computeLiveAnalysis()`(`race_ops_analysis.js`から新規切り出し、main()の夜間集計ロジックと共有)でその場で都度集計するよう変更した(読み取り専用、ネットワーク取得なし)。GETによる書き込みが無いことは変更後も維持・再確認済み。
  2. 「0円参入を拒否する」— `scripts/lib/race_ops_event_store.js`の`validateAndNormalizeActualBets()`に、買い目別は0円(未購入)を許容しつつ合計が100円未満なら拒否する検証を追加(エラーメッセージ「購入額を入力するか、見送りを選択してください」)。`recordUserEntry()`・`POST /race/action`の両レイヤーで検証される。
  - 追加テスト: `tests/race_ops_event_store.regression.test.js`(+6項目)・`tests/race_ops_server.regression.test.js`(+17項目、テスト22a〜22e)。全274項目PASS(既存の合格分は変更・後退なし)。

## gtools実績ログのGist自動同期(2026-08-17〜)

gtools.htmlの予想ログ(`kyotei_v2`)は日々iPhoneのブラウザlocalStorageに溜まるため、PC側のClaude Codeから直接読めない(手動エクスポート&貼り付けが必要だった)問題への対応。

- **gtools.html側**: `saveLogs()`(ログの追加・編集・削除・配当反映が全て経由する唯一の書き込み関数)にフックを追加し、書き込みのたびに2.5秒デバウンスで非公開(`public:false`)Gistへ自動アップロードする(`scripts/gtools.html`内、`doGistSync()`)。初回は新規Gist作成、以降は同じGist IDへPATCHで上書き。トークン未設定時は何もしない(既存動作に影響なし)。設定は「ログ」タブ内のカードから、GitHubトークン(`gist`スコープのclassic PAT。**fine-grained PATはGist未対応のため使えない**)を貼り付けるだけ。
- **PC側**: `scripts/fetch_gist_log.js`が`.env`の`GITHUB_GIST_TOKEN`/`GITHUB_GIST_ID`を使ってGistを取得し、`logs/gtools_actual_log.json`へ保存。`GARON_NightlyDiagnosis`(22:45)の直前に実行され、`reports/proposal_*.md`と`reports/dashboard.html`の両方に「実績データ(gtoolsの実際の記録)」セクション/タイルとして反映される(`scripts/lib/gtools_actual.js`が集計ロジックを共有)。**シミュレーション(閾値ベースの機械的な参入判定)と実績(実際の記録)は別集計として並べて表示**しており、どちらかに一本化するかは実績データが十分溜まってから判断する。gtools同期データには賭け金(単価)情報が含まれないため、正確なROI/純損益は計算せず、件数・的中率・的中時配当合計の比較にとどめている。
- **トークンは用途別に2本発行**(同じトークンを使い回さない): iPhone用(書き込み、gtools.html内`localStorage`保存)とPC用(読み取り、`.env`の`GITHUB_GIST_TOKEN`)。どちらも`kyotei_gemini_key`/`NTFY_TOPIC`と同じ既存の信頼モデル(クライアント側平文 / `.gitignore`済み`.env`)を踏襲している。
- **有効化済み(2026-08-18)**: トークン発行・`.env`設定完了、`fetch_gist_log.js`の疎通確認済み(初回759件取得)。**既知の注意点**: GitHub Gist APIは1MB超のファイルを`content`フィールドで切り詰める(`truncated:true`)。ログが増えて1MBを超えたことで一度発生し、`file.truncated`を見て`raw_url`から完全な内容を取得するフォールバックを追加して解消した。今後さらにログが増えても同じ経路で対応できる。
- **初回取得(2026-08-18)で判明した論点**: gtools実績759件の的中率(32.7%)が、シミュレーション(daikibo_archiveベース、閾値91)の的中率(50.0%)と明確に乖離。ただし単純比較はできない(実績は閾値74→82→90→91と変遷した全期間の実際の判断を含み、シミュレーションは「今の閾値91を通過したレースだけ」の集計のため、母集団が異なる)。原因調査は別途実施。

**モーター成績相関分析(`scripts/motor_correlation_analysis.js`)の制約(2026-08-16確認)**: 生の「モーター履歴」(`motorHistory`、レースごとの時系列)は全5,973レース中1件しか取得できておらず使用不可。代わりに艇ごとのモーター成績統計(`motorRank`/`motor2ren`/`motorContribP`、全体の約98%で値あり)を使う。SG/G1等のレース格式(`grade`/`raceCategory`)はアーカイブのスキーマに存在せず、級別の絞り込みは現状不可能(将来収集パイプライン側を拡張すれば対応可能)。

**セッション開始時の提示ルール**: 下記「理想スケジュールとフェーズ移行」の「新セッション開始時のチェック順序」に統合した。そちらを参照。

## 理想スケジュールとフェーズ移行(2026-08-17〜)

GARONは「無人稼働インフラの完成度」と「実際に予想を出す・当たる」が別軸で進む。インフラがどのフェーズにあっても、日々の予想作成・投稿(下記「原則」参照)は独立して継続する。

### フェーズ定義

| フェーズ | 内容 | 状態(2026-08-17時点) |
|---|---|---|
| 1: 基盤構築 | 無人運用インフラ全13タスクの登録・S4Uログオン化・深夜自動再起動・Windows Updateアクティブ時間・緊急停止/再開・ntfy疎通週次チェック | 完了 |
| 2: ブロック待機 | kyoteibiyori.comのブロック継続中。インフラは稼働しているが新規データ収集・実質的なリアルタイム参入判定ができない | **現在ここ**(2026-08-16 22:36〜継続中。`GARON_SiteBlockMonitor`が15分間隔で監視) |
| 3: 実機検証 | ブロック解除後、下記4ステップを順に実施 | 未着手 |
| 4: 本格採用 | シャドーモードの実績を確認した上で、リアルタイム参入判定を正式な参戦判断として採用 | 未着手 |

### フェーズ2→3移行手順(ブロック解除がトリガー)

ブロックが解除されたら、前のステップが終わってから次へ、の順で進める。

1. **バックフィル完了** — `daikibo_archive_*.json`のresulted:false件数が0になるまで`GARON_NightlyBackfill`(毎晩22:15、2日分ずつ)を待つ。2026-08-17時点で8/9(105レース)・8/15(3レース)分が未消化、8/10〜8/14・8/16以降はブロックのため収集自体が未実施。
2. **閾値91再検証** — `GARON_NightlyDiagnosis`が生成する`reports/proposal_*.md`で、バックフィル完了後の完全なデータに基づくROI>=91閾値のheld-out検証を再確認する。ブロック中の空白期間(8/10〜8/14等)でデータが偏っていないか要確認。
3. **リアルタイムスクリーニング実機テスト** — ブロック解除後、`GARON_RealtimeScreening`が実際に当日レースを取得・判定できているか(`logs/realtime_screening.log`で判定件数>0、ブロックスキップ以外のログが出ているか)を確認する。
4. **シャドーモード期間** — 判定結果は記録するが実際の参戦判断には使わず、後から答え合わせする期間を置く。厳守ルール3(n<30は信用しない)と同じ基準で、**n>=30件**(できればn=60〜80)蓄積するまで継続する。

### フェーズ3→4移行条件

シャドーモードで蓄積したn>=30件の判定成績が、閾値の想定(ROI>=91水準)から大きく外れていないことを確認できたら、リアルタイム参入判定の出力を正式な参戦判断として採用する(フェーズ4)。乖離が大きい場合はフェーズ3に留まり、閾値・ロジックを見直す。

### 新セッション開始時のチェック順序

新しいセッションを開始したら、本題に入る前に以下の順で確認し、要点(あれば)と「現在フェーズ・次にすべきこと」を一度提示する。

1. **提案レポート等** — `reports/`内の`proposal_*.md`・`data_quality_*.md`・`skip_reason_*.md`・`research_findings_*.md`・`devil_findings_*.md`・`hr_findings_*.md`・`sns_research_findings_*.md`・`audit_findings_*.md`・`company_report_*.md`(5部隊の統合レポート、2026-08-19〜)・`cost_benefit_*.md`のうち、また`reports/research_log.md`(仮説トラッカー、2026-08-19〜)に新規追記が無いかも確認する。`reports/.last_presented`(日付文字列のみのマーカーファイル。無ければ「まだ何も提示していない」扱い)の日付より新しいものが無いか確認。あれば要点を提示し、`reports/.last_presented`をその日付で更新する。(2026-08-19、人事部が発見: 5部隊の成果物ファイル名パターンが元々このチェック対象から漏れていた)
1.5. **GARON RESEARCH OSタスク(2026-09-01〜)** — `node scripts/research_os_task_cli.js list --status=NEW`で、Codex発の未処理研究提案(`research_os/tasks/`、`GARON_CodexDailyResearch`実行後に`research_os_ingest_codex.js`が自動でタスク化する)が無いか確認する。あれば、既存の`cases.md`・`research_log.md`との重複を確認した上でCOOが選別し、採用する場合は1晩最大1件までを研究テーマとして着手する(却下・保留の場合も`update --task=ID --status=REJECTED/HOLD --note=理由`で必ず記録する)。採用してcases.mdへ正式登録する際は、そのタスクを`--status=ACCEPTED --case=GARON-YYYYMMDD-NNN`で更新し、研究完了後に`--status=DONE`にする(NEWから直接DONEには遷移できない設計)。詳細は`reports/garon_research_os_design_2026-08-31.md`・`scripts/lib/research_os.js`参照。
2. **13タスクの有効化状態** — `Get-ScheduledTask -TaskName "GARON_*"`で全13タスクが`Ready`になっているか確認する(2026-08-19、人事部が発見: 8/17のEmergencyStop以降、この確認がセッション開始チェックに含まれておらず約8時間の無効化に気づけなかった実例あり)。
2. **ブロック状況** — `logs/.site_block_state.json`の`blocked`/`since`/`lastCheckedAt`を確認する。
3. **ダッシュボード** — `reports/dashboard.html`の最終更新日時・累計参戦件数・的中率・ROI・純損益を確認する。
4. **現在フェーズの判定と提示** — 上記の結果を踏まえ、上記フェーズ定義のどこにいるか(基本的にはブロック状況で2↔3を判定)を一言で示し、次にすべきことを一言添える。その後で本題に入る。
4.5. **通知一時停止フラグの確認(2026-08-31〜)** — `node scripts/emergency_diagnose.js`を実行するか`logs/current_status.md`を直接確認し、「⚠️ 通知が一時停止中です」が出ていないか確認する。出ている場合、自動再開は行われない設計(緊急時Codex引き継ぎ体制v3 §9)のため、他の作業より先にCEOへ「通知を再開してよいか」を確認すること。無断で再開しない。
5. **朝のタスク表提出(2026-08-28〜、CEO指示による恒久ルール)** — その日最初のセッションでは、「3本の時間軸」(会社運営・発信・研究の理想の1日をタイムラインで示すArtifact)を必ず提示する。前日の結果・夜間の研究成果(research_log.md新規分)・今日の判断待ち事項を反映して更新すること。既存のArtifact URLを`action: "list"`または過去のセッション記録から特定し、同じURLで再公開する(新規URLを乱発しない)。完全無人の自動送信は現状できない(ヘッドレス実行の安全性未解消のため)ため、CEOがその日最初にセッションを開始した時点でCOOが提示する運用とする。

### 原則: 開発作業と実際の予想発信は別物

無人稼働インフラがどのフェーズにあっても(たとえフェーズ2でブロックが続き自動化が実質止まっていても)、雄大さんの**日々のiPhoneでの予想作成・X投稿は普段通り継続する**。sg_narutou.htmlを手動で使う既存フローは本自動化インフラの外側にあり、依存関係が無い。自動化はあくまで「将来的に検証を厚くする・省力化する」ための並行トラックであり、その進捗状況を理由に日々の予想発信を止めない。

### CEOの運用体制・報告カデンス(2026-08-19〜)

- **CEO(雄大さん)は日中は本業があり、PC・Claude Codeに常時張り付いているわけではない。** 判断を仰ぐ内容は、リアルタイムで都度ではなく、まとまった形(提案書・報告書・日報)で届ける方が実態に合っている。
- **PCの運用場所(現状は暫定)**: 通常はPCを自宅に置いて電源を常時つけっぱなしにする運用が基本。ただし2026-08-16からのkyoteibiyori.comブロック(フェーズ2)が続いている間は、PCを会社に持参し、個人用iPhoneのテザリングで稼働させる暫定運用を取っている(会社用iPhoneでのテザリング実測は2026-08-19に別途実施済み、詳細は本セクション上部の運用インフラ記述参照)。ブロックが解除され次第、自宅常時稼働に戻る想定。
- **将来構想(リモート運用)**: 雄大さんが外出先からiPhoneでClaude Code本体を操作し、システムの稼働状況はntfy通知で把握する運用を目指す。あわせて、**毎朝・毎晩にClaudeから提案書・報告書・日報を提出し、CEOがそれを見て判断する**という運用フローを希望している。
- **現状とのギャップ**: 夜間(22時台)は`GARON_NightlyDiagnosis`(提案書)・`GARON_DraftSkipReason`(見送り理由下書き)・`GARON_UpdateDashboard`(ダッシュボード更新)が既に自動生成しているが、いずれも「条件を満たした時だけ」生成する設計であり、また**朝の報告に相当するものは現状存在しない**。「毎朝・毎晩」を厳密に満たすには、①朝の定時報告タスクの新設、②夜間レポート群を「条件付き生成」から「毎日必ず提出」に変える設計変更、のどちらか(または両方)が必要になる。これは今後の実装候補であり、着手前に雄大さんの確認を取ること(厳守ルール1)。
- **エンジン修正の頻度ルール(2026-08-19明言)**: スコアロジック・閾値等の本番エンジンへの修正提案は、**1日1回にまとめる**。日中に複数の改善案(例: 2026-08-19の研究部隊のgap帯仮説・反証部隊のVENUE_ROI較正ズレ指摘)が出ても、その都度バラバラに本番へ反映しない。まとめてレポート化し、CEOがそれを見て1日1回の判断で採否を決める運用とする。

## GitHubリポジトリ

`https://github.com/gt-eng-7k3xq2/kyotei` (GitHub Pagesで公開) と連携している。ローカルの`C:\garon`とは別の場所(`C:\garon\gt-eng-7k3xq2`)にcloneして運用しており、`C:\garon`自体はgit管理下ではない。

- リポジトリ側のファイル名は**スペース区切り**(例: `sg narutou.html`)。ローカルはアンダースコア区切り(`sg_narutou.html`)なので、push前に名前を対応させて手動コピーする必要がある(自動リネームの仕組みは無い)。
- `daikibo_archive_*.json`(実データ)はリポジトリに含めない(`.gitignore`で除外)。GitHub Pagesは公開サイトのため、生のレースデータを載せない方針。
- `tests/`・`CLAUDE.md`はリポジトリにも含める。
- **公開ページ(dashboard.html)の自動push認証(2026-09-01〜)**: `scripts/backfill_missing_fields.js`の`refreshAndPublishDashboard()`が毎回`git push`する仕組みだが、従来のGit Credential Manager(ブラウザ認証)は無人実行中に認証切れすると無期限にハングし、バッチ全体を止める事故が起きた(2026-09-01発見・修正、execSyncに30秒timeoutを追加済み)。恒久対策として、このリポジトリだけに絞ったfine-grained PAT(Contents: Read and write。旧トークンは2026-11-30に失効し、公開pushが止まった。2026-12-01にCEOが再発行〈garon-dashboard-push-2、失効 2027-12-01〉。次の更新期限は2027-12-01の少し前)を発行し、`gt-eng-7k3xq2/.git/config`の`remote.origin.url`に埋め込み済み(`.git/config`はリポジトリの追跡対象外なので漏洩しない)。**トークン発行時の既知の罠**: PowerShellの`git remote set-url`にトークンを直接引数として渡すと、コマンドライン経由の文字コード変換で文字列が破損することを確認した(93文字のトークンが263文字の破損データに化ける)。この種の設定は`.git/config`をテキストファイルとして直接編集する方が安全。トークンの期限が切れたら同じ手順(fine-grained PAT新規発行→`.git/config`の該当行を直接書き換え)で更新する。

## 厳守ルール

1. **実装前に必ずユーザーに確認を取ること。** 提案・合意なしにコードの変更を書き始めない。
2. **修正後は必ず`node --check`で構文確認すること。** 上記の方法で`<script>`内容を抽出してから実行する。これらは単一HTMLファイルの実運用ツールであり、構文エラーが1つでも入るとファイル全体が読み込み不能になり、本番ツールが即座に使えなくなる。
3. **n<30のサンプルは信用しないこと。** バックテスト・検証結果でサンプル数(n)が30未満の集計は「傾向」として扱わず、結論の根拠にしない。既存コード内でもn=60〜80を「傾向として信頼できる目安」としている箇所がある(gtools.html, kyotei_backtest.html)。それより緩い閾値で判断を確定させない。
4. **本番エンジン(sg_narutou.html/garon_q_engine.html等)への変更がCEO承認を得て本番反映された後、回帰テストが通り実際に一定時間本番で問題なく動いたことを確認できたら、`git tag -a verified-YYYY-MM-DD-N`でそのコミットに「正常動作確認済み」の記録を残すこと。** 確認日時・実行したテスト・エンジンバージョン・確認者・本番稼働確認の有無をタグメッセージに含める(緊急時Codex引き継ぎ体制v3 §8.3、`reports/garon_emergency_codex_handoff_design_2026-08-31.md`参照)。この記録は緊急時の復旧先の第一候補として使われるため、省略しないこと。
5. **追加の従量課金を一切禁止する(2026-09-01、CEO緊急指示・恒久方針)。** GARONで許容する費用はClaude Pro(月額約3,000円)とCodex Pro(月額約3,000円)の月額固定料金のみ。Anthropic API・OpenAI APIその他一切の従量課金(APIキー経由の利用)を使わない。月額プランの利用上限に達したら処理を停止・延期し、APIキーへ自動または手動でフォールバックしない。**この方針は今後変更しない。** 実務上の要件:
   - AI呼び出し(ヘッドレスclaude -p等)を行うコードは、月額プラン(OAuth)認証であることをコード側で確認できない限りfail-closed(実行拒否)で書くこと。「動くはずだから」という推測で従量課金経路を許可しない
   - `ANTHROPIC_API_KEY`・`OPENAI_API_KEY`等のAPIキー環境変数は、GARONのどのスクリプト・タスクからも設定・参照・フォールバック利用しないこと。もし将来これらのキーが(他用途で)このPC上に存在するようになっても、GARON側のコードから使ってはいけない
   - 課金を伴う可能性のあるテスト(実クラウドAI呼び出し)は、CEOの明示的な承認を得てからのみ実行する。自動実行・スケジュール実行に組み込まない
   - 実装例: `scripts/run_research_os_processor.js`(2026-09-01実装)は、環境変数`RESEARCH_OS_ALLOW_REAL_CLAUDE=1`が明示的に設定され、かつ月額プラン認証をコードで確認できた場合のみ実クラウド呼び出しを行う。無人スケジュール実行では常にこのフラグを設定せず、fail-closedでスキップする設計とすること
   - 既知の例外(2026-09-01時点で確認済み、今回の方針とは別に元から存在する経路): `sg_narutou.html`(展開コメント生成)・`gtools.html`(朝投稿生成)がブラウザ側でGemini API(`kyotei_gemini_key`/`gemini_key`、クライアント側平文保存)を呼び出す機能が既存する。これはCEOが手動で使う既存の生産機能であり、Windowsタスクスケジューラの無人実行タスクからは呼ばれない。本方針の対象(Anthropic/OpenAI等の自動化経路)とは性質が異なるが、存在自体は認識しておくこと
6. **開発作業自体もトークン消費を意識すること(2026-09-01、CEO指示。Claude Pro週間枠の節約が目的で、品質・安全性の検証を省略する意味ではない)。**
   - 調査前に対象ファイルを絞る。関係ないファイルまで先回りして読まない
   - 同じ大容量ファイル(cases.md・research_log.md・daikibo_archive_*.json等)を同一セッション内で繰り返し全文読み込みしない。一度読んだ内容は覚えておく
   - まず`rg`(Grep)等で該当箇所を特定してから、必要な範囲だけ`Read`する。ファイル全文を先に読んでから絞り込まない
   - 既にセッション内で確認済みの内容(過去の調査結果・既存コードの挙動等)を、思い出せば済むのに再調査しない
   - 数行の小さな修正のために、不要なサブエージェント(Agent tool)を起動しない。サブエージェントは相応の規模の独立した調査・検証が必要な時だけ使う
   - 回帰テストは変更が影響する必要な範囲から実行する(無関係な広範囲のテストまで毎回全部流さない。ただし品質確認として必要なテストは省略しない)
   - ユーザーへの進捗説明・報告は簡潔にし、同じ内容を何度も言い換えて繰り返さない
   - **これらは効率化のためのルールであり、品質・安全性のために必要な検証(node --checkでの構文確認、回帰テスト、本番ファイルへの影響確認等)を省略してよいという意味ではない。** 省略してよいのは「無駄な読み込み・無駄な繰り返し」であって「必要な確認」ではない
7. **学習成果物(モデル再学習・候補モデル比較)を外部(Codex等)から受け取る、または内部で生成する際は、必ず以下を同梱・記録すること(2026-09-05、GARON-20260905-001の反証部隊指摘を受けて追加)。** kinsetsu6m候補(P1)の独立監査で、学習に実際使われた生データの出所が成果物からもGARON側の記録からも追跡不能という調査ギャップが発覚した(結論への実害はなかったが、独立した安全網が偶然働いた結果に過ぎない)。今後はこれを偶然に頼らず構造的に担保する。
   - 生学習データそのもの、または内容ハッシュ付きの不変スナップショット
   - 生データのSHA-256
   - 特徴量生成コード(学習・推論の両方で同一のものを使うこと)
   - 生成後の特徴量(モデルへの入力ベクトル)のハッシュ
   - 学習対象レースID一覧(日付+会場+レース番号等で一意に特定できる形)
   - 学習コード本体
   - 実行環境(Python・NumPy・scikit-learn・SciPy等、モデルの再現に影響し得る主要ライブラリ)のバージョン
   - 乱数シード・ハイパーパラメータ一式
   - 学習済みモデル本体
   - 展開後(gzip解凍後)モデルのハッシュ(**圧縮ファイル自体のハッシュではなく、これを再現性確認の基準にすること**。HistGradientBoostingClassifier等はハードウェア〈CPU/BLAS〉依存でモデルのシリアライズが環境ごとに異なり得るため、圧縮バイト列の一致を再現性の基準にすると、正当な候補を誤って「未検証」と判定しかねない。予測値〈`predict_proba`等〉が既知の参照値と一致するかで真正性を判断すること)
   - 固定評価データ(学習に使っていない、評価専用のレース集合)
   - 再現コマンド(誰が実行しても同じ検証ができる具体的な手順)

   **追加(2026-09-05、GARON-20260905-009の反証部隊指摘を受けて追加)**: `daikibo_archive_*.json`はバックフィルにより後日中身が書き換わるため、「パスとハッシュだけを成果物として記録する」方式は、原本が変化した後の再検証で数値がズレる(結論への影響は無くても再現性の見た目を損なう)ことが判明した。今後は以下も遵守すること。
   - **研究開始時に実際に読み込んだ入力データを物理的に複製保存すること。** 元の`daikibo_archive_*.json`等へのパスだけを成果物としない(パス参照は原本の変化に追随してしまうため、再現性の担保にならない)
   - スナップショットは研究専用の新規ファイルとして保存する(既存の凍結データ・他案件のスナップショットを上書きしない)
   - raceIdHash(レース単位の識別子一覧のハッシュ)だけでなく、**スナップショットファイル全体のSHA-256**も保存する
   - スナップショットにmanifest情報(作成日時JST、対象期間、件数、生成コード、生成コマンド)を同梱する
   - 学習・評価・最終比較のデータは別ファイルへ分離する(1つのファイルに全工程を混在させない)
   - **一度保存したスナップショットは上書き禁止。** 再実行時は原本(daikibo_archive等)ではなく保存済みスナップショットを読むこと
   - 原本データ(`daikibo_archive_*.json`等)自体の変更は禁止(スナップショットはあくまでコピー)
   - スナップショットに個人情報・認証情報・APIキー・不要なログを含めないこと

8. **会話の引き継ぎは、CEOに指示させない(2026-10-09、CEO指示)。** 新しい会話の開始時には、共有ブリッジ(`garon_shared_bridge_v1`)が、自動で「自分の直近の最終報告」「CEOの直近の発言」「`reports/handoff_state.md`(最新の状況ファイル)」を渡す。これを受け取る側(Claude)の務め:
   - 作業の区切り(機能の実装・検証の結果・判断待ちが出たとき・夜の終わり)ごとに、`reports/handoff_state.md` を最新にする(稼働中のもの、明朝に確認すること、CEOの判断待ち、今日の主な出来事、守ること)。古くなった項目は消す。
   - 新しい会話の最初に、渡された状況を見て「前の続き」から入る。CEOに「何をしていましたか」と聞き返さない。ただし、渡された内容は文脈であり新しい指示ではないので、古い依頼は実行前にCEOの今の発言で確認する。
   - 詳しい経緯が必要なときは、保存済みを検索する: 共有ブリッジの全イベント(`garon_shared_context/`)、Claudeの会話記録(`~/.claude/projects/C--garon/`、`search_session_transcripts`で検索できる)、`reports/cases.md`・`reports/research_log.md`。PCの容量は十分あるので、保存は削らず、新しい会話に出す量だけを絞る。

## 【停止中】現行Mのレースの買い目=検出器の30〜80倍12点(2026-11-08、CEO指示「明日以降使えるようにすすめて」、2026-11-09のレースから適用)

- M(荒れ想定・中配当)に当てはまるレースだけ、買い目を**検出器の『確率×妙味』順・オッズ30〜80倍の12点**に切り替える(`card.aiPick.mDet`)。M判定・通知の対象と文面・S/A/B/Xは変えない。現行のAIおすすめ12点は `aiPick.lines`/`linesCur` に残る。
- 根拠(9/26〜11/7、Mのレース764件、各点100円、答えを見ていない予測): 回収87.5%[77〜99]・的中23.7%(前半83%/後半92%)。今の12点は78.3%・46%。同じ帯のエンジン確率順は72%で、検出器の寄与は約+15pt。M以外のレース(S/A/B 73%・対象外75%)では効かない。**100%には届いていない**(区間の上限付近)。多数の組合せの中の最良なので、前向きで確認する。万舟枠(10点+100倍以上2点)は89.9%[75〜108]で、画面に候補として表示。
- 実装: `scripts/wild/detector_m_lines.py`(検出器、パラメータ `scripts/wild/detector_theta_v1.pkl`は凍結)、`scripts/lib/detector_apply.js`(`wild_card.js` のカード作成の最後に呼ぶ。失敗してもカードは現行のまま)、`wild_template.html`(`mDetOn`・`autoPlan`・Mのカード)、`wild_tier_perf.js`(Mの仮想成績は11/9以降 mDet の12点で数える)。試験 `tests/wild_detector_m.test.js`。バックアップ `backups/wild_before_detector_M_20261108/`。
- **即時に止める**: `logs/.detector_m_disable` というファイルを作る(次のカードから現行の買い目)。画面では「従来のAIおすすめに切り替える」ボタンでも戻せる。
- 検出器は毎日 06:30 更新の `state_latest.pkl` を使う。別に、影の運用(`research/detector_live_20261108/shadow_*.py`、記録のみ)も継続(タスク未登録、管理者PowerShellで `scripts/register_detector_shadow_task.ps1`)。

## 共通認識: 未来のデータを待たず、過去データで早く実装水準まで持っていく(2026-11-08、CEO指示。Claude・Codex共通)

未来のデータを貯めて待つより、**今あるデータ、または過去にさかのぼって、早く実装できる水準まで持っていく**。検証は、過去データの時間分割(学習前の期間だけで評価、dev/finalの未学習期間、walk-forward)でその場で合否を出す。「前向きの記録が貯まるまで判断しない」を既定にしない。事後選択・リークの対策は、待つことではなく手順で担保する(仕様を先に固定、評価期間は一度だけ開封、使い回した期間を独立検証と呼ばない、手つかずの期間を最終確認に残す、多重比較の補正)。前向き記録は、実装後の安全確認として並走させる。本番ロジックの変更はCEO承認が必要という従来のルールは変わらない。

## M(中配当)の補正=直前情報を足した確率で判定・12点(2026-11-09、CEO指示「Mだけにするか」→「進めて」、2026-11-09のレースから適用(カード作成が始まった時点から))

- エンジンの確率(120通り)を土台に、**締切の約10分前(カード作成時)に取れる直前情報**(展示タイム・チルト・体重・調整重量・部品交換の5項目)で補正した確率を作り、現行と同じ規則(`rules_m.py`=`research/eval_harness_20261103/rules.py`の写し)で**Mの判定と12点だけ**を出す(`card.aiPick.mCorr`)。S/A/B/Xの判定・通知、荒れ度の表示、AIおすすめ(`aiPick.lines`)は変えない。買い目の点数(12)・参入の規則・狙い配当の考え方は変わらない。
- 根拠(未学習の2026-05-01〜09-25、22,905レース、M判定のレース): 今=1日21.6本・的中17.9%・回収72.5%[67〜79] → 補正=1日18.8本・的中18.1%・回収79.7%[73〜88]。**差+7.3pt、日単位の対応のある区間[+0.6〜+13.9]**。100%には届かない。Xは同条件で60.7%に悪化(標本小・偶然)したため、**Mだけに適用**。S/A/Bはほぼ変わらず適用しない。三連単の対数損失は 3.7738→3.7547(新情報の全項目では3.7390だが、スタ展・オリジナル展示・気象・開催格はカード作成時に取れない/取得元で尺度が違うため使わない)。
- 実装: `scripts/wild/m_correct.py`(補正+M判定。係数 `m_correct_theta_v1.pkl` は凍結、学習=2025-04-15〜2026-09-25の新情報あり61,130レース、土台=エンジンの確率)、`scripts/wild/rules_m.py`、`scripts/lib/m_correct_apply.js`(`wild_card.js`のカード作成の最後に呼ぶ。失敗・条件外のカードは、これまでのエンジンの規則のまま)、`wild_live.js`の`mInfo`・`wild_template.html`の`mOfCard`/`mCorrOn`/`autoPlan`/Mのカード(補正後の12点と、補正前に切り替えるボタン)。通知M・Mの仮想成績(`wild_tier_perf.js`の`computeMPerf`)は`mInfo`経由で、2026-11-10以降は補正後の判定・12点。試験 `tests/wild_m_correct.test.js`(19項目)。バックアップ `backups/wild_before_M_correct_20261109/`(画面・成績)、`backups/wild_before_detector_M_20261108/`(カード作成・mInfoの補正前)。研究コード `research/newinfo_20261109/`。
- **即時に止める**: `logs/.m_correct_disable` というファイルを作る(次のカードからエンジンの規則)。適用開始日は環境変数 `M_CORRECT_FROM` で変えられる。
- 既知の注意: カードのエンジン確率は0.01%に丸められるため、補正前に下限(1e-6)を置く。展示タイムが全艇そろわないカードは補正しない(`preinfo_missing`/`preinfo_partial`、エンジンの規則のまま)。部品交換の数は、直前情報の文字列の「×」の数で数える(学習時の公式の部品リストの件数と近似)。
- 前向きの安全確認: 11/10以降のMの通知・仮想成績が、研究の見込み(1日約19本・回収約80%)から大きく外れていないかを、2週間程度で確認する。


## M(edge)の運用(2026-11-13、CEO決定「もう運用しよう」、案件GARON-20261113-001)

- **M(edge)=Mのうち、判定に使う従来の12点について エンジンの確率計÷市場の確率計(通知時点のオッズ、120通りで正規化)>=1.25 のレース。** Mの内数で、判定・買い目・音・優先度は変えない。通知は【WILD M(edge)】(同じレースで二重通知しない)・本文に「edge1.32。」。画面は一覧・参入の目安・Mカードのタグが「M(edge)」、Mカードに edge の値。
- 根拠(区間は0をまたぐ=前向きに確認中): 8/21〜9/28(独立・エンジン未学習)でM類似のedge>=1.25が的中21.8%・回収99.0%(その他18.4%・80.4%)、10/21〜11/11(本番カード)で的中29.8%・回収99.6%(その他約17%・約66%)。配当(約40〜54倍)はMと同じ。1日約4〜5件。**回収100%超は謳わない。**
- 実績の記録: 運用開始日(2026-11-13)以降の前向きの仮想成績(通知が来たレースだけ・12点各点100円)を、M(edge)・それ以外のM・M全体で並べて記録(`computeMEdgePerf`、稼働状況ページ、夜の報告ntfy)。n<30は参考外。再現しなければ表示を止める(M_EDGE_MIN=99)。
- 実装: scripts/lib/wild_live.js(edgeValue・mInfo・indexRow・通知)、wild_template.html(mOfCard。関数1つに自己完結=試験が丸ごと取り出すため)、wild_tier_perf.js、wild_status.js、status.html、research_digest_ntfy.js、wild_scan.js。試験 tests/wild_m_edge.test.js。判定の合成(従来の12点、3.5〜6倍)と、逃げ込み(1号艇頭2点を入れた後)の合成は別の値。通知・一覧・稼働状況の「合成」は判定の合成で、違うときだけ「(逃げ込み3.0倍)」を併記(2026-11-13)。

## M・B方式(従来のM判定+V1の補正後12点)の導入準備(2026-11-09、CEO指示「導入準備を進めて。本番のBへの切替とタスク登録は試験結果を見て別途判断」)

- **現状は『C(現行V1)が維持されたまま』。Bは明示的に有効化しない限り動かない。** 方式はカード作成時に `card.aiPick.mCorr.mode` へ保存される(B / C / A)。通知(mInfo)・画面・仮想成績・稼働状況は、カードに保存された方式だけを使い、いまのスイッチで過去のカードを読み替えない。作成済みカードの削除・再作成は通常の戻し方に含めない(切替・停止は以後のカードから)。
- **スイッチ**: 通常=C。`logs/.m_buy_b_enable` というファイルを作ると、以後に作られるカードがB(従来のMの対象+補正後12点。V1が適用できない・補正後12点が作れないカードは、そのカードだけ従来12点=Aに戻り、`bFallback`に理由を残す)。そのファイルを消すと以後のカードはC。既存のV1停止(`logs/.m_correct_disable`)が有効なら、Bの有効化に関係なくA(従来の判定+従来の12点)。
- **Bの仕様**: Mの対象は従来の規則(荒れやすさ>0.40・従来12点の合成3.5〜6倍・確率合計15%以上・S/A/B以外)。買い目だけV1の補正後12点(`mCorr.linesB`。m_correct.pyは判定と独立に12点を作る。以前は m_correct_apply.js が非Mの分を捨てていた)。判定用の合成(`mJudgeGosei`)と買い目の合成(`mGosei`)は別に持つ。
- **記録**: 通知の記録(`logs/wild/notified_日付.json`)に、通知時の方式(`mMode`)と買い目の12点(`mLines`)を残す。
- **変更箇所**: scripts/lib/m_correct_apply.js(mode・linesB・bEnabled・bSource・bFallback・builtAtの保存、B有効化ファイルの読み取り)、scripts/lib/wild_live.js(mInfo・indexRow)、scripts/wild_scan.js(通知の記録)、scripts/wild/wild_template.html→garon_wild.html(mOfCard・mBCard/mBLines/mBOn・autoPlan・mCard)。m_correct.py・係数・rules_m.pyは変更なし(V1は凍結)。試験 `node tests/wild_m_b.test.js`(約15分)。バックアップ `backups/wild_before_B_20261109/`。
- **根拠(事後選択を含む、同じ44日・同じ10,000回の日単位再標本)**: 従来Mだった678件・同じ投資額で、A 82.6%→B 90.2%、損失が約6.2万円減(B−A +7.57pt[-2.76〜+17.09]、最大寄与の日を外して+5.36pt[-4.56〜+14.00])。B自体は90.16%[76.63〜104.22]で約8万円の赤字。「従来より損失を減らす候補」であり、週・月の黒字化の根拠ではない。詳細 reports/mcorrect_B_vs_A_2026-11-09.md・reports/mcorrect_B_implementation_plan_2026-11-09.md。影の記録 scripts/mcorr_shadow_*.py(仕様固定 scripts/mcorr_shadow_spec.json、タスクは未登録)は導入後の確認に使う。160日の蓄積は切替判断の前提にしない。
- **戻し方**: (1) BをやめてCに戻す = `logs/.m_buy_b_enable` を消す。(2) 従来方式Aに戻す = 既存の `logs/.m_correct_disable` を作る(V1も止まる)。(3) 実装差分を取り消して導入前の状態に戻す = backups/wild_before_B_20261109/ の4ファイル(m_correct_apply.js・wild_live.js・wild_scan.js・wild_template.html)を戻して `node scripts/wild/build_wild_html.js`。保存済みカードに残る追加項目は旧コードが無視する。

## K(確信度0.40以上)の通知(2026-11-13、CEO指示「確信度0.4に名前をつけて、通知に加えて」)

- **K** = AIおすすめ12点(`card.aiPick.lines`)のエンジン確率の合計(p12)が**0.40以上**のレース。S/A/B・M・M(edge)・Xとは別に、ntfyの【WILD K】(優先度4=音あり、キー`K_会場_R`、1日の上限は無し)で通知する。**既存のS/A/B・M・M(edge)・Xの通知は変えていない**(Kはその追加。実カードではKのほぼ全てがS/A/Bと重なるため、同じレースにS/A/BとKの2通が来る)。本文は「確信度43%。」付き。
- 根拠(各点100円・12点、確定払戻。直近24日は的中49%・回収88%だったが、**長期は1日約4本・的中44〜45%・的中時約22倍・回収約82%[75〜89]**、評価側 2025-12〜2026-09 の約4.3万レース。閾値0.34〜0.46で回収約80〜87%の緩やかな上りで、0.40は特別な値ではない。平均配当が約22倍と低く、回収は約85%で頭打ち)。**回収100%超は謳わない**。reports/research_pcut_2026-11-13.md。
- **CEOの運用方針(2026-11-13)**: 今後の参入(CEO自身が記録する予想)は**Kとm(edge)のみ**にする。S/A/B・M・Xの通知は、これまでどおり届く。
- 実装: scripts/lib/wild_live.js(`kInfo`・`wildKNotificationFor`・`K_P12_MIN`・indexRowの`k/kP12`)、scripts/wild_scan.js(通知ループ)、scripts/wild/wild_template.html(`kOfCard`・一覧とレース画面のKタグ。判定は`wild_live.js`と同じ)、scripts/lib/wild_tier_perf.js(`computeKPerf`、2026-11-13以降の前向き、通知が来たものだけ・各点100円)、scripts/lib/wild_status.js(`kNotified/kCardsToday/kPerf`、行の`k`)、gt-eng-7k3xq2/status.html(Kの行)、scripts/research_digest_ntfy.js(夜の報告にK)。試験 `node tests/wild_k.test.js`(5項目)。バックアップ `backups/wild_before_K_20261113/`。
- **止める/戻す**: `K_P12_MIN`(scripts/lib/wild_live.js)を99にすれば、Kは一切出ない(通知・タグとも)。画面は`kOfCard`の0.40も99に(同じ値にすること)。完全に戻すときはバックアップの7ファイルを戻して`node scripts/wild/build_wild_html.js`。

## L(オッズ50〜300倍の12点、2026-12-01運用開始、CEO指示「50倍以上を狙うランクを実装したい」「最善を尽くせ」、案件GARON-20261130-L1)

- **L** = オッズ(通知時点)50〜300倍の出目から、妙味の検出器(市場offset+出走表、`scripts/wild/detector_theta_v1.pkl`・凍結)の『確率P×妙味r(=P²/q)』の順に12点を選び(`card.aiPick.L`)、**12点のP合計(p12)が0.155以上**のレース。S/A/B・K・M・Xとは別枠の追加で、既存の判定・通知・買い目は変えていない。ntfyの【WILD L】(優先度4=音あり、キー`L_会場_R`、1日の上限は無し、締切3分前を切ったら送らない)。本文は「50倍以上の12点。合成○倍。12点の確率合計○%」付き。
- 根拠(検出器の学習は〜2026-09-25。**その日時点の特徴・カード作成時のオッズ・確定払戻・各点100円、research/L_forward_20261130**): 9/26〜11/29の9,644レースで、p12>=0.155(約15レース/日)の的中率19.5%・回収93%[80〜107]・的中時の平均約58倍・1日約3件。学習にも選択にも使っていない11/8〜11/29だけで、的中率19.3%・回収94%。**ただし帯・点数・並び方を複数比べた中の最良なので、回収は実際より高く出ている可能性がある(点のオッズ別の回収もばらつく)。100%超は謳わない。** エンジン確率順の同じ形は的中率約11%・回収約74%、検出器の『妙味の出目』(50〜300倍・r>=1.3)は回収約84%だがレース的中率は3〜5%。確定オッズ基準の約94〜98%は、通知時点・独立期間では約84〜94%に縮んだ(reports/research_log.md 2026-11-30夜)。
- 実装: `scripts/wild/l_model.py`(L判定・12点。python)、`scripts/lib/l_apply.js`(`wild_card.js`のカード作成の最後に呼ぶ。失敗してもカードは現行のまま。適用開始 `L_APPLY_FROM`=2026-12-01)、`scripts/lib/wild_live.js`(`lInfo`・`wildLNotificationFor`・`L_P12_MIN`・indexRowの`l/lP12/lGosei/lLines`)、`scripts/wild_scan.js`(通知ループ。RaceOpsが数十秒おきに別プロセスで起動するため、再起動は不要)、`scripts/wild/wild_template.html`→`garon_wild.html`(一覧・詳細のLタグ、Lの12点の表、買い方の切替「L(50倍以上12点)」。Lだけのカードは既定でLの12点がおまかせ案)、`scripts/lib/wild_tier_perf.js`(`computeLPerf`、12/1以降の前向き、通知が来たものだけ・各点100円)、`scripts/lib/wild_status.js`(`lNotified/lCardsToday/lPerf`、行のtier=L)、`gt-eng-7k3xq2/status.html`(Lの行。公開はCEO承認後にpush)、`scripts/research_digest_ntfy.js`(夜の報告にL)。試験 `node tests/wild_l.test.js`(8項目、実際のPythonでのカード作成を含む)。バックアップ `backups/wild_before_L_20261201/`。
- **ほかの目安(S・A・B・K・M・X)と同じ扱い(2026-11-30夜、CEO指示「Lも同様に。尺度が違っても参入ランクの一つとして」)**: 通知は独立して出す・公式結果の自動取得の対象(`wild_scan.js`)・WILD画面の一覧に出す(S/A/B/X/Mだけだった一覧の表示条件に、K・Lを追加)・稼働状況ページの『今日の通知』行・成績表のL列(全日・日別)・『目安ごとの平買い/配分』(`wild_alloc_perf.js`のKEYSにL、買い目はLの12点。試験 `tests/wild_l_alloc.test.js`)・夜の報告・計算失敗の警告。**公開用の記録(`scripts/publish_grok_status.js`、K と M(edge) だけ)にはLを入れていない**(外部への公開なので、CEO判断)。
- **止める/戻す**: `logs/.l_disable` というファイルを作る(次のカードからL無し)。通知だけ止めるなら `L_P12_MIN`(wild_live.js・画面の同名定数)を99にする。完全に戻すときは、バックアップのファイルを戻して `node scripts/wild/build_wild_html.js`。
- **L V2(2026-12-01夜、CEO承認「軸3点保証とコメント自動作成で進めて」)**: AIの最有力頭(1着確率が最大の艇=軸)の出目を、50〜300倍の中から最低3点入れる(`l_model.py` `L_AXIS_MIN`)。以後に作られるカードから適用(`aiPick.L.version='GARON-L-V2'`、`aiPick.L.axis`)。**それ以前に作られた今日のカードはV1(軸なし)のまま残る**ので、Lの前向き成績(`computeLPerf`等)はV1とV2が混ざる。検証(9/26〜11/29、p12>=0.155の固定閾値): 軸なし 約15R/日・的中19.3%・回収92%(独立93%) → 軸3点 約14R/日・的中18.8%・回収89%(独立87%)。差は偶然の範囲(区間は±13pt程度)だが、承認時の説明(94%対93%)は『1日15本の上位』という別の選び方での数字だった。**コメント**: `scripts/lib/l_comment.js`(決定論・LLM不使用)が、軸艇の事実(モーター・展示・平均STの6艇中の順位が上位2位以内)と買い目の構成だけで2〜3行を作る(`aiPick.L.comment`)。展開の理由・後付けは書かない。艇の呼び方は『❺+選手名フルネーム(空白なし)』(2026-12-01夜、CEO指示「選手名フルネームでね」。文の側で付ける。画面の最終確認ではfullNamesを通さない=名前が二重になるため)。文はCEO指定(2026-12-01夜、3回目の改訂): 事実あり『❺は狙い目。モーター2位で、この人気は低すぎる。』(「この人気は低すぎる」は、AIの1着確率が市場の見立てより5%超高く軸が1番人気でないときだけ。事実は順位で、最大2つ)、2・3着『❶は2着まで。頭は気配のいい❺から。』(1号艇が買い目のどこに入るかのとおりに2着/3着/2・3着、1号艇が頭にあるときは使わない)、事実なし3通り『人気の❶は嫌いたい。ここは配当を取りにいく。』(1番人気の艇が頭の出目に1点も無いときだけ。艇は実際の1番人気)『上位人気は軽視。妙味のある目だけを買う。』(同じ条件)『ここは荒れると見る。穴目から狙う。』(荒れやすさ50%以上のときだけ)。どれも使えないときは『穴目を12点で拾う。当たれば大きい。』。使える文の中からレースごとに回す。試験 `node tests/wild_l_axis.test.js`(5項目)。バックアップ `backups/l_axis_20261201/`。戻すとき: `l_model.py` の `L_AXIS_MIN` を0にする(軸の保証なし。コメントは軸が決まる限り作られる)。
- 12/1の確認事項: (1) カード作成時にLが付いているか(`logs/wild/cards/2026-12-01/*.json` の `aiPick.L`、`aiPick.lReason`)。(2) 本番の特徴量(`state_latest.pkl`、毎朝6:30更新)と、検証で使った「その日時点の特徴」が一致しているか=本番のp12と、翌日 research/L_forward_20261130 のリプレイで再計算したp12の突き合わせ(ここだけは未検証)。(3) 通知が1日約15本か。(4) 前向きの成績(稼働状況・夜の報告のL行)。n<30は参考外。

## 稼働状況: 1レース5000円の平買い/配分の並列の仮想成績(2026-11-25、CEO指示「しばらく仮想で運用するが、過去分遡って平買い回収と配分回収を並べて掲示して。バグ漏れのないよう徹底的に確認してから実装して」)

- 稼働状況(status.html)の**成績タブ**に、目安(参入対象=KまたはM(edge)・K・M(edge)・M・S・A・B・X・全カード)ごとに、「平買い(**1点100円×12点=1,200円**、いまの運用と同じ)」と「配分(**1レース5000円**)」の仮想の回収率・損益・ガミ件数を、2026-10-01以降の全カードへ**過去にさかのぼって**並べる(2026-11-25夜、CEO指示「平買いは一点100円」)。さらに**今日タブ・成績タブの上段・日別・各レースのカード**で、俺が参入したレースの平買い/配分を並べる(買い目は同じなので1つの一覧に配分額を重ねて表示)。**本番の判定・買い目・通知・画面のおまかせ案・公式の仮想成績は変えていない(表示だけ)。**
- 配分=各点に「当たれば5000円以上になる最小額」(5000÷オッズ、100円単位)を先に置き、残りをエンジン確率×オッズの2乗に比例して振る(`scripts/lib/wild_alloc_perf.js`)。平買い=1点100円。根拠と限界は `reports/research_log.md` 2026-11-25、`research/alloc5000_20261125/`。**研究では全カードで配分が平買いを約4〜5pt上回ったが、参入対象(K・M(edge))の件数では差が小さい(-0.1pt、n=570)。しばらくこの表で前向きに確認する。100%超は謳わない。**
- 実装: `scripts/lib/wild_alloc_perf.js`(集計。過去の確定した日は `logs/wild_alloc_perf_cache.json` に日別で保存して使い回す。コード変更・24時間・今日と昨日は作り直す)、`scripts/lib/wild_status.js`(`st.allocPerf`。稼働状況が読まれるたびに計算)、`gt-eng-7k3xq2/status.html`(`renderAlloc`)。試験 `node tests/wild_alloc_perf.test.js`(13項目)。研究側の独立実装(Python)と8,229レースで金額が完全一致することを確認済み。バックアップ `backups/alloc_status_20261125/`。止める: `wild_status.js` の `st.allocPerf` の1行を消す(画面は何も出さない)。

## J(軸型L、2026-12-02運用開始、CEO指示「本日から実装、稼働を進めたい。検証をすすめて」、案件GARON-20261130-L1)

- **【2026-12-02夜、CEO決定】J判定のしきい値は p12>=0.144(1日約12本、過去の回収約95%[78〜113])。p12>=0.155(1日約4.3本、回収約110%[84〜135])のJだけ、通知の題名に🔥を付けて区別する(`jStrong`。従来の🔥参入おすすめ=recは、Jの題名では使わない)。画面のタグは『🔥J』/『J』。成績は`jPerf`(全J)と`jPerf.strong`(🔥のみ)。以下の0.155の記述は、🔥の基準。**
- **J** = Lと同じ検出器(`detector_theta_v1.pkl`・凍結)・50〜300倍・12点のP合計(p12)>=0.144(🔥は0.155)のうち、**検出器の最有力頭(軸)の出目が12点中8点以上**入るレース(`card.aiPick.J`、軸の出目を確率×妙味の順に8点入れ、残りも同じ順で12点。帯内に軸の出目が8点そろわないレースはJにしない)。S/A/B・K・L・M・Xとは別枠の追加で、既存の判定・通知・買い目は変えていない。ntfyの【WILD J】(優先度4=音あり、キー`J_会場_R`、1日の上限は無し、締切3分前を切ったら送らない)。本文は「5号艇を軸に12点。合成○倍。12点の確率合計○%」付き。コメントは`l_comment.js`を流用(軸艇の事実のみ)。
- **根拠は弱い(反証部隊の結論=採用不可・前向き確認が必要)**: 9/26〜11/29(日付不整合を直した特徴、各点100円、カード作成時オッズ・確定払戻)で軸8点は1日4.8本・的中21%・回収104.7%[83〜127](前半107/後半102、n316)、軸10点は109.0%[81〜138](n170)。ただし比べた約144設定の補正後は現行Lと区別できず(補正p≈0.95〜1.0)、段差(7点91%→8点105%)は入替点の的中数件の差で機序は説明できない、的中時の配当の上位3件を除くと約91〜93%でLと同水準、10件除くと約75%。エンジンの頭を軸にした版は弱い。**100%超は謳わない。CEO決定により、前向きで確認しながら稼働させる。**
- 実装: `scripts/wild/l_model.py`(`J_AXIS_MIN=8`、Lと同じ呼び出しでJも返す)、`scripts/lib/l_apply.js`(`ap.J`、`J_APPLY_FROM`=2026-12-02、停止=`logs/.j_disable`)、`scripts/lib/wild_live.js`(`jInfo`・`wildJNotificationFor`・indexRowの`j/jP12/jGosei/jAxis/jLines/jComment`)、`scripts/wild_scan.js`(通知ループ・結果取得対象)、`scripts/wild/wild_template.html`→`garon_wild.html`(一覧・詳細のJタグ、Jの12点の表、買い方「J(軸型L)」)、`scripts/lib/wild_tier_perf.js`(`computeJPerf`、12/2以降の前向き、通知が来たものだけ・各点100円)、`scripts/lib/wild_status.js`(`jNotified/jCardsToday/jPerf`、行のtier=J)、`scripts/lib/wild_alloc_perf.js`(KEYSにJ)。試験 `node tests/wild_j.test.js`(9項目、実際のl_model.pyを含む)・`node tests/wild_j_scan.test.js`(4項目、本物のwild_scan.jsで通知・記録・二重防止・失敗後の再試行を通す。送信は差し替え)。通し確認(2026-12-02朝): 本番と同じ経路(`wild_card.buildWildCard`→`applyL`(python)→`indexRow`→通知文)を昨日12/1の実レース12件で流し、不一致0。ブラウザで画面(一覧のタグ・買い方ボタン・Jの表・おまかせ案・最終確認のコメント)の描画を確認、JSエラー無し。バックアップ `backups/wild_before_J_20261202/`。**2026-12-02夜、CEO指示『全ての付帯システムの更新』により、稼働状況ページ(gt-eng-7k3xq2/status.html。成績表のJ列・今日の通知のJ行と🔥J行・配分表のJ。公開済み、コミット6e060dd)・夜の報告(research_digest_ntfy.jsのjLine)・平買い/配分(wild_alloc_perf.jsのKEYS)にJを追加。Grok用の公開記録(publish_grok_status.js)にもJを追加(CEO指示。項目はvenue/race/type/result/payoutMultipleとJだけのstrong=🔥の印。買い目・確率・軸は出さない)。監査(2026-12-02)で見つかった軽微な不整合(J行のstate、計算失敗の警告`jFailed`、status.htmlの注記・🔥・色)は修正済み。注意: `logs/.l_disable`を作るとJも止まる(Jだけ止める=`logs/.j_disable`)。**
- **止める/戻す**: `logs/.j_disable` というファイルを作る(次のカードからJ無し)。通知だけ止めるなら `jInfo` の `L_P12_MIN` 比較を99にする。完全に戻すときはバックアップのファイルを戻して `node scripts/wild/build_wild_html.js`。
- **見つかった不具合(2026-12-02、反証部隊)**: `research/L_forward_20261130/replay_live_features.py`が特徴量の日付に入力のraceDate(全件2026-11-30)を使っていた(実レース日と不一致)。結果へのリークではなく、検出器の力も壊していない(対数損失差-0.029)が、Lの『回収93%』は修正後95.6%、N・軸型の数字も動いた。**修正済み(日付を`e['date']`に。旧特徴は`live_features_asof_BAD_date.pkl`)。このスクリプトで作った過去数字(L_story*.py・L_agree.py・L_axis_eng*.py・N_*.py)は修正前の値の場合がある**(`research_log.md`2026-12-02参照)。未確認: 本番の特徴(`state_latest.pkl`、毎朝6:30更新)と日付を直したリプレイの特徴の一致。
- 12/2の確認事項: (1)カード作成時にJが付くか(`logs/wild/cards/2026-12-02/*.json`の`aiPick.J`、`aiPick.jReason`)、(2)通知が1日約3〜5本か、(3)前向きの成績(稼働状況の`jPerf`)。n<30は参考外、n>=60〜80まで判断しない。

## 締切直前オッズ・確定オッズの記録と、結果取得の全カード化(2026-12-02、CEO指示「記録の追加のみ・判定ロジックは変更しない」)

- **結果取得を全カードへ**: `scripts/wild_scan.js` の取得対象(wanted)に、目安に当てはまらない全カードを追加(目安・記録のレースが先)。間隔・上限は従来のまま(払戻金一覧は全場1回、1Rずつは最大4件・3秒あけ)。**2026-12-02以降のカードから結果が付く**(過去の目安外カードの結果は未補完)。
- **直前オッズ・確定オッズの記録**: 新しい通信はしない。既存の `GARON_OddsSnapshot`(`scripts/odds_snapshot.js`、公式、全レース、締切15/8/3/1分前と確定後+12分)の記録を `scripts/lib/wild_odds_rec.js` が読み、カードの出目(AIおすすめ・13点・従来12点・X・M・L・J)だけを `logs/wild/oddsrec_日付.json` に保存(取得時刻・各点オッズ)。直前=締切の0〜6分前に取れた3分前(無ければ8分前)、確定=確定後のスナップ。`wild_scan.js` が毎回当日と前日を埋める(冪等)。過去は 2026-10-13〜(スナップのある日)を埋め済み。確定オッズが払戻と合わないレースは `final.suspect`(順延等、23件)。
- **成績の追加列**: `wild_tier_perf.js` の `summarize`、`wild_alloc_perf.js` に `roiFinal`(=従来のroi、公式の払戻=確定オッズ基準)・`roiPre`(同じ買い目を直前オッズで払い戻した場合)・`roiFinalSame`(直前が取れたレースだけの確定基準、roiPreと同じ集合で比べる用)・`nPre` を追加。従来の値は変更なし。
- 見えた傾向(参考、n小): 的中した出目の直前÷確定は中央値1.03・平均1.12(的中した出目は締切直前に売れてオッズが下がる傾向)。S/A/B 同レース比較で確定71.7%・直前78.4%。**どちらも100%未満。**
- 試験 `node tests/wild_odds_rec.test.js`(12項目)。バックアップ `backups/wild_odds_rec_20261202/`(wild_scan.js・wild_tier_perf.js・wild_alloc_perf.js)。戻す: 3ファイルを戻すだけ(wild_odds_rec.js・oddsrec_*.json は残っても無害)。

- **J/L統合通知(2026-12-02、CEO決定「Aで行こう」)**: JとLの12点の集合が同じレース(Lの12点に軸が自然に8点入るケース。p12も同じ)は、通知を1本にまとめ、題名を【WILD J/L】(強は🔥)にしてJの通知として送る(`wild_live.js` の `jlSame`、`wildLNotificationFor` はこのとき null、`wild_scan.js` のJの通知で J_ と L_ の両キーを記録=成績はJ・Lの両方に数える。L_ には `mergedWithJ`)。すでにLとして送った後に同一と分かった場合は二重に送らず J_ の記録(`mergedWithL`)だけ残す。買い目が違うJとL、Jだけ(0.144〜0.155)は従来どおり。判定の中身は変更なし。試験 `node tests/wild_jl_merge.test.js`(5項目)。バックアップ `backups/wild_JL_merge_20261202/`(wild_scan.js・wild_live.js)。

## 生データの毎日自動エクスポート(2026-12-02、CEO指示、Grok Bot分析用)

- プライベートリポジトリ `gt-eng-7k3xq2/garon-data`(main)へ、毎日23:00にタスク `GARON_ExportData` が自動push。出力フォルダ `C:\garon_data_export`(git、リモート設定済み。トークンは `.git/config` の remote URL に埋め込み〔fine-grained PAT、garon-data のContents: Read and writeのみ、期限2027-12-02〕。更新時は `.git/config` をテキストで編集)。
- 実装(読み取り専用。既存のカード・判定・通知には触らない): `scripts/export_garon_data.js`(CSV: data/cards・points・results日別と params、README_COLUMNS.md)、`scripts/push_garon_data.js`(秘密情報の走査→commit→push。ntfy通知は失敗時のみ)、`scripts/run_push_garon_data.cmd`、登録 `scripts/register_export_data_task.ps1`(解除 `unregister_export_data_task.ps1`)。試験 `node tests/export_garon_data.test.js`(15項目)。
- **V1列(記録のみの試験運用、2026-12-02、CEO許可)**: points に `buy_v1`・`amount_yen_v1`、cards に `v1_points`。EV(エンジン確率×通知時オッズ)>=1.3 かつ通知時オッズ<=50倍の目(オッズ無し・9999は対象外、点数上限なし)。書き出し時に保存済みカードから計算するだけで、通知・判定・公開には使わない。2週間の記録の後、通知や公開に使うかはCEOが判断。止める: 環境変数 `GARON_EXPORT_V1=0`、または `export_garon_data.js` の `V1_EXPORT` を false。バックアップ `backups/export_v1_20261202/`。
- 参考値(2026-10-13〜12-02、事後選択を含む、各点100円の仮想): 1日約100レース・約223点、回収約97%。**100%超は謳わない。前向きで確認する。**
