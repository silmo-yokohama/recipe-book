# ER図

Supabase のプロジェクト recipe-book（東京）のテーブルのつながり。正本は `migrations/` の SQL で、テーブルを変えたらこの図も直す。

- 画面から読めるのは `recipes`、`recipe_changes`、`recipe_pairs`、`tags`、`recipe_tags`、`units`、`recipe_view_counts`
- 画面から読めないのは `recipe_sources`、`recipe_revisions`、`recipe_view_log`
- `units` と `recipes` は外部キーでつながっていない。`phases` の中の材料の `unit` を、保存の前にトリガーが `units` と照らし合わせる（点線）

```mermaid
erDiagram
    recipes {
        text id PK "20261213-k7m2 の形"
        text title
        text summary
        recipe_category category "main side soup staple snack sweets"
        recipe_origin origin "import original"
        text source_url
        jsonb phases "材料と手順"
        jsonb changes_from_source "元から変えた点と理由"
        jsonb ai_notes "AI の補足"
        text taste "味の総評"
        text_array main_foods "主な食材"
        jsonb nutrition "栄養の概算"
        text photo_path
        boolean is_favorite
        integer schema_version
        timestamptz created_at
        timestamptz updated_at "中身を変えたときだけ進む"
    }
    recipe_sources {
        text recipe_id PK, FK
        jsonb texts "元の文章"
        text memo
    }
    recipe_revisions {
        bigint id PK
        text recipe_id FK
        jsonb snapshot "上書き前の行"
        timestamptz created_at
    }
    recipe_changes {
        bigint id PK
        text recipe_id FK
        date changed_on
        text feedback "作った感想"
        text adjustments "どこをどう調整したか"
        bigint revision_id FK "対応する前の版"
        timestamptz created_at
    }
    recipe_pairs {
        text recipe_a PK, FK "ID の小さいほう"
        text recipe_b PK, FK
        text reason
        timestamptz created_at
    }
    tags {
        bigint id PK
        tag_kind kind "cuisine method taste scene mood"
        text name UK
        text description
        integer sort_order
    }
    recipe_tags {
        text recipe_id PK, FK
        bigint tag_id PK, FK
    }
    units {
        text code PK "g 大さじ 少々 など"
        boolean scalable "false は分量を持たない"
        text placement "before は大さじ1 after は300g"
        text amount_style "fraction は分数 decimal は小数"
        numeric teaspoons "小さじ何杯分か 大さじ3 小さじ1 ほかは null"
        integer sort_order
    }
    recipe_view_counts {
        text recipe_id PK, FK
        bigint view_count
        date last_viewed_on
    }
    recipe_view_log {
        text recipe_id PK, FK
        uuid device_id PK
        date viewed_on PK
    }

    recipes ||--o| recipe_sources : "原文"
    recipes ||--o{ recipe_revisions : "前の版"
    recipes ||--o{ recipe_changes : "変更履歴"
    recipe_revisions |o--o{ recipe_changes : "調整のもと"
    recipes ||--o{ recipe_pairs : "組 A"
    recipes ||--o{ recipe_pairs : "組 B"
    recipes ||--o{ recipe_tags : "付いたタグ"
    tags ||--o{ recipe_tags : "付け先"
    recipes ||--o| recipe_view_counts : "閲覧数"
    recipes ||--o{ recipe_view_log : "閲覧の記録"
    recipes }o..o{ units : "phases の単位"
```

`text_array` は Postgres の `text[]`（図の書き方の都合で名前を変えている）。
