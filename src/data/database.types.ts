// 仕様: docs/specs/data.md#型の定義
// Supabase から自動で作った型の定義。手で書き換えず、テーブルを変えたら作り直す。

export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "17.1";
  };
  public: {
    Tables: {
      recipe_changes: {
        Row: {
          adjustments: string | null;
          changed_on: string;
          created_at: string;
          feedback: string | null;
          id: number;
          recipe_id: string;
          revision_id: number | null;
        };
        ComputedFields: never;
        Insert: {
          adjustments?: string | null;
          changed_on?: string;
          created_at?: string;
          feedback?: string | null;
          id?: never;
          recipe_id: string;
          revision_id?: number | null;
        };
        Update: {
          adjustments?: string | null;
          changed_on?: string;
          created_at?: string;
          feedback?: string | null;
          id?: never;
          recipe_id?: string;
          revision_id?: number | null;
        };
        Relationships: [
          {
            foreignKeyName: "recipe_changes_recipe_id_fkey";
            columns: ["recipe_id"];
            isOneToOne: false;
            referencedRelation: "recipes";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "recipe_changes_revision_id_fkey";
            columns: ["revision_id"];
            isOneToOne: false;
            referencedRelation: "recipe_revisions";
            referencedColumns: ["id"];
          },
        ];
      };
      recipe_pairs: {
        Row: {
          created_at: string;
          reason: string;
          recipe_a: string;
          recipe_b: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          reason: string;
          recipe_a: string;
          recipe_b: string;
        };
        Update: {
          created_at?: string;
          reason?: string;
          recipe_a?: string;
          recipe_b?: string;
        };
        Relationships: [
          {
            foreignKeyName: "recipe_pairs_recipe_a_fkey";
            columns: ["recipe_a"];
            isOneToOne: false;
            referencedRelation: "recipes";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "recipe_pairs_recipe_b_fkey";
            columns: ["recipe_b"];
            isOneToOne: false;
            referencedRelation: "recipes";
            referencedColumns: ["id"];
          },
        ];
      };
      recipe_revisions: {
        Row: {
          created_at: string;
          id: number;
          recipe_id: string;
          snapshot: NonNullable<Json>;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: never;
          recipe_id: string;
          snapshot: NonNullable<Json>;
        };
        Update: {
          created_at?: string;
          id?: never;
          recipe_id?: string;
          snapshot?: NonNullable<Json>;
        };
        Relationships: [
          {
            foreignKeyName: "recipe_revisions_recipe_id_fkey";
            columns: ["recipe_id"];
            isOneToOne: false;
            referencedRelation: "recipes";
            referencedColumns: ["id"];
          },
        ];
      };
      recipe_sources: {
        Row: {
          memo: string | null;
          recipe_id: string;
          texts: NonNullable<Json>;
        };
        ComputedFields: never;
        Insert: {
          memo?: string | null;
          recipe_id: string;
          texts?: NonNullable<Json>;
        };
        Update: {
          memo?: string | null;
          recipe_id?: string;
          texts?: NonNullable<Json>;
        };
        Relationships: [
          {
            foreignKeyName: "recipe_sources_recipe_id_fkey";
            columns: ["recipe_id"];
            isOneToOne: true;
            referencedRelation: "recipes";
            referencedColumns: ["id"];
          },
        ];
      };
      recipe_tags: {
        Row: {
          recipe_id: string;
          tag_id: number;
        };
        ComputedFields: never;
        Insert: {
          recipe_id: string;
          tag_id: number;
        };
        Update: {
          recipe_id?: string;
          tag_id?: number;
        };
        Relationships: [
          {
            foreignKeyName: "recipe_tags_recipe_id_fkey";
            columns: ["recipe_id"];
            isOneToOne: false;
            referencedRelation: "recipes";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "recipe_tags_tag_id_fkey";
            columns: ["tag_id"];
            isOneToOne: false;
            referencedRelation: "tags";
            referencedColumns: ["id"];
          },
        ];
      };
      recipe_view_counts: {
        Row: {
          last_viewed_on: string | null;
          recipe_id: string;
          view_count: number;
        };
        ComputedFields: never;
        Insert: {
          last_viewed_on?: string | null;
          recipe_id: string;
          view_count?: number;
        };
        Update: {
          last_viewed_on?: string | null;
          recipe_id?: string;
          view_count?: number;
        };
        Relationships: [
          {
            foreignKeyName: "recipe_view_counts_recipe_id_fkey";
            columns: ["recipe_id"];
            isOneToOne: true;
            referencedRelation: "recipes";
            referencedColumns: ["id"];
          },
        ];
      };
      recipe_view_log: {
        Row: {
          device_id: string;
          recipe_id: string;
          viewed_on: string;
        };
        ComputedFields: never;
        Insert: {
          device_id: string;
          recipe_id: string;
          viewed_on: string;
        };
        Update: {
          device_id?: string;
          recipe_id?: string;
          viewed_on?: string;
        };
        Relationships: [
          {
            foreignKeyName: "recipe_view_log_recipe_id_fkey";
            columns: ["recipe_id"];
            isOneToOne: false;
            referencedRelation: "recipes";
            referencedColumns: ["id"];
          },
        ];
      };
      recipes: {
        Row: {
          ai_notes: NonNullable<Json>;
          category: Database["public"]["Enums"]["recipe_category"];
          changes_from_source: NonNullable<Json>;
          created_at: string;
          id: string;
          is_favorite: boolean;
          main_foods: string[];
          nutrition: Json | null;
          origin: Database["public"]["Enums"]["recipe_origin"];
          phases: NonNullable<Json>;
          photo_path: string | null;
          schema_version: number;
          source_url: string | null;
          summary: string | null;
          taste: string | null;
          title: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          ai_notes?: NonNullable<Json>;
          category: Database["public"]["Enums"]["recipe_category"];
          changes_from_source?: NonNullable<Json>;
          created_at?: string;
          id?: string;
          is_favorite?: boolean;
          main_foods?: string[];
          nutrition?: Json | null;
          origin: Database["public"]["Enums"]["recipe_origin"];
          phases: NonNullable<Json>;
          photo_path?: string | null;
          schema_version?: number;
          source_url?: string | null;
          summary?: string | null;
          taste?: string | null;
          title: string;
          updated_at?: string;
        };
        Update: {
          ai_notes?: NonNullable<Json>;
          category?: Database["public"]["Enums"]["recipe_category"];
          changes_from_source?: NonNullable<Json>;
          created_at?: string;
          id?: string;
          is_favorite?: boolean;
          main_foods?: string[];
          nutrition?: Json | null;
          origin?: Database["public"]["Enums"]["recipe_origin"];
          phases?: NonNullable<Json>;
          photo_path?: string | null;
          schema_version?: number;
          source_url?: string | null;
          summary?: string | null;
          taste?: string | null;
          title?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      tags: {
        Row: {
          description: string | null;
          id: number;
          kind: Database["public"]["Enums"]["tag_kind"];
          name: string;
          sort_order: number;
        };
        ComputedFields: never;
        Insert: {
          description?: string | null;
          id?: never;
          kind: Database["public"]["Enums"]["tag_kind"];
          name: string;
          sort_order?: number;
        };
        Update: {
          description?: string | null;
          id?: never;
          kind?: Database["public"]["Enums"]["tag_kind"];
          name?: string;
          sort_order?: number;
        };
        Relationships: [];
      };
      units: {
        Row: {
          amount_style: string;
          code: string;
          placement: string;
          scalable: boolean;
          sort_order: number;
          teaspoons: number | null;
        };
        ComputedFields: never;
        Insert: {
          amount_style?: string;
          code: string;
          placement?: string;
          scalable?: boolean;
          sort_order?: number;
          teaspoons?: number | null;
        };
        Update: {
          amount_style?: string;
          code?: string;
          placement?: string;
          scalable?: boolean;
          sort_order?: number;
          teaspoons?: number | null;
        };
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      count_recipe_view:
        | { Args: { p_recipe_id: string }; Returns: number }
        | {
            Args: { p_device_id: string; p_recipe_id: string };
            Returns: number;
          };
      new_recipe_id: { Args: Record<PropertyKey, never>; Returns: string };
    };
    Enums: {
      recipe_category: "main" | "side" | "soup" | "staple" | "snack" | "sweets";
      recipe_origin: "import" | "original";
      tag_kind: "cuisine" | "method" | "taste" | "scene" | "mood";
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">;

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    keyof DefaultSchema["Enums"] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    keyof DefaultSchema["CompositeTypes"] | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  public: {
    Enums: {
      recipe_category: ["main", "side", "soup", "staple", "snack", "sweets"],
      recipe_origin: ["import", "original"],
      tag_kind: ["cuisine", "method", "taste", "scene", "mood"],
    },
  },
} as const;
