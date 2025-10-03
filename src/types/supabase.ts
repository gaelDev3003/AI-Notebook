export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "13.0.4";
  };
  public: {
    Tables: {
      quizmaker_questions: {
        Row: {
          choices: string[] | null;
          correct_answer_bool: boolean | null;
          correct_answer_index: number | null;
          created_at: string | null;
          explanation: string;
          id: string;
          question: string;
          question_order: number;
          quiz_id: string;
          type: string;
        };
        Insert: {
          choices?: string[] | null;
          correct_answer_bool?: boolean | null;
          correct_answer_index?: number | null;
          created_at?: string | null;
          explanation: string;
          id?: string;
          question: string;
          question_order: number;
          quiz_id: string;
          type: string;
        };
        Update: {
          choices?: string[] | null;
          correct_answer_bool?: boolean | null;
          correct_answer_index?: number | null;
          created_at?: string | null;
          explanation?: string;
          id?: string;
          question?: string;
          question_order?: number;
          quiz_id?: string;
          type?: string;
        };
        Relationships: [
          {
            foreignKeyName: "quizmaker_questions_quiz_id_fkey";
            columns: ["quiz_id"];
            isOneToOne: false;
            referencedRelation: "quizmaker_quizzes";
            referencedColumns: ["id"];
          }
        ];
      };
      quizmaker_quiz_attempts: {
        Row: {
          answers: Json | null;
          created_at: string | null;
          id: string;
          quiz_id: string;
          score: number;
          total_questions: number;
          user_id: string;
        };
        Insert: {
          answers?: Json | null;
          created_at?: string | null;
          id?: string;
          quiz_id: string;
          score: number;
          total_questions: number;
          user_id: string;
        };
        Update: {
          answers?: Json | null;
          created_at?: string | null;
          id?: string;
          quiz_id?: string;
          score?: number;
          total_questions?: number;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "quizmaker_quiz_attempts_quiz_id_fkey";
            columns: ["quiz_id"];
            isOneToOne: false;
            referencedRelation: "quizmaker_quizzes";
            referencedColumns: ["id"];
          }
        ];
      };
      quizmaker_quizzes: {
        Row: {
          attempt_count: number | null;
          best_score: number | null;
          created_at: string | null;
          id: string;
          language: string;
          source_text: string;
          title: string;
          total_questions: number;
          updated_at: string | null;
          user_id: string;
        };
        Insert: {
          attempt_count?: number | null;
          best_score?: number | null;
          created_at?: string | null;
          id?: string;
          language: string;
          source_text: string;
          title: string;
          total_questions: number;
          updated_at?: string | null;
          user_id: string;
        };
        Update: {
          attempt_count?: number | null;
          best_score?: number | null;
          created_at?: string | null;
          id?: string;
          language?: string;
          source_text?: string;
          title?: string;
          total_questions?: number;
          updated_at?: string | null;
          user_id?: string;
        };
        Relationships: [];
      };
      smartplanner_comments: {
        Row: {
          body: string;
          created_at: string | null;
          id: string;
          owner: string | null;
          task_id: string | null;
          updated_at: string | null;
        };
        Insert: {
          body: string;
          created_at?: string | null;
          id?: string;
          owner?: string | null;
          task_id?: string | null;
          updated_at?: string | null;
        };
        Update: {
          body?: string;
          created_at?: string | null;
          id?: string;
          owner?: string | null;
          task_id?: string | null;
          updated_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "comments_task_id_fkey";
            columns: ["task_id"];
            isOneToOne: false;
            referencedRelation: "smartplanner_tasks";
            referencedColumns: ["id"];
          }
        ];
      };
      smartplanner_tasks: {
        Row: {
          completed_at: string | null;
          created_at: string | null;
          description: string | null;
          id: string;
          owner: string | null;
          scheduled_date: string | null;
          start_scheduled_at: string | null;
          started_at: string | null;
          status: string;
          tags: string[] | null;
          title: string;
          topic: string | null;
        };
        Insert: {
          completed_at?: string | null;
          created_at?: string | null;
          description?: string | null;
          id?: string;
          owner?: string | null;
          scheduled_date?: string | null;
          start_scheduled_at?: string | null;
          started_at?: string | null;
          status?: string;
          tags?: string[] | null;
          title: string;
          topic?: string | null;
        };
        Update: {
          completed_at?: string | null;
          created_at?: string | null;
          description?: string | null;
          id?: string;
          owner?: string | null;
          scheduled_date?: string | null;
          start_scheduled_at?: string | null;
          started_at?: string | null;
          status?: string;
          tags?: string[] | null;
          title?: string;
          topic?: string | null;
        };
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      whoami: {
        Args: Record<PropertyKey, never>;
        Returns: string;
      };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
  notebook: {
    Tables: {
      notebooks: {
        Row: {
          id: string;
          owner: string;
          title: string;
          created_at: string | null;
          updated_at: string | null;
        };
        Insert: {
          id?: string;
          owner?: string; // Optional because DB default = auth.uid()
          title: string;
          created_at?: string | null;
          updated_at?: string | null;
        };
        Update: {
          id?: string;
          owner?: string;
          title?: string;
          created_at?: string | null;
          updated_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "notebooks_owner_fkey";
            columns: ["owner"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["id"];
          }
        ];
      };
      sources: {
        Row: {
          id: string;
          notebook_id: string;
          url: string;
          title: string | null;
          content: string | null;
          created_at: string | null;
          updated_at: string | null;
          normalized_url: string | null;
        };
        Insert: {
          id?: string;
          notebook_id: string;
          url: string;
          title?: string | null;
          content?: string | null;
          created_at?: string | null;
          updated_at?: string | null;
          normalized_url?: string | null;
        };
        Update: {
          id?: string;
          notebook_id?: string;
          url?: string;
          title?: string | null;
          content?: string | null;
          created_at?: string | null;
          updated_at?: string | null;
          normalized_url?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "sources_notebook_id_fkey";
            columns: ["notebook_id"];
            isOneToOne: false;
            referencedRelation: "notebooks";
            referencedColumns: ["id"];
          }
        ];
      };
      messages: {
        Row: {
          id: string;
          notebook_id: string;
          role: string;
          content: string;
          source_ids: string[] | null;
          created_at: string | null;
        };
        Insert: {
          id?: string;
          notebook_id: string;
          role: string;
          content: string;
          source_ids?: string[] | null;
          created_at?: string | null;
        };
        Update: {
          id?: string;
          notebook_id?: string;
          role?: string;
          content?: string;
          source_ids?: string[] | null;
          created_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "messages_notebook_id_fkey";
            columns: ["notebook_id"];
            isOneToOne: false;
            referencedRelation: "notebooks";
            referencedColumns: ["id"];
          }
        ];
      };
      overview_jobs: {
        Row: {
          id: string;
          notebook_id: string;
          status: string;
          outline: string | null;
          script: string | null;
          shownotes: string | null;
          created_at: string | null;
          updated_at: string | null;
          request_hash: string;
          debate_content: string | null;
          quiz_content: string | null;
        };
        Insert: {
          id?: string;
          notebook_id: string;
          status?: string;
          outline?: string | null;
          script?: string | null;
          shownotes?: string | null;
          created_at?: string | null;
          updated_at?: string | null;
          request_hash?: string;
          debate_content?: string | null;
          quiz_content?: string | null;
        };
        Update: {
          id?: string;
          notebook_id?: string;
          status?: string;
          outline?: string | null;
          script?: string | null;
          shownotes?: string | null;
          created_at?: string | null;
          updated_at?: string | null;
          request_hash?: string;
          debate_content?: string | null;
          quiz_content?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "overview_jobs_notebook_id_fkey";
            columns: ["notebook_id"];
            isOneToOne: false;
            referencedRelation: "notebooks";
            referencedColumns: ["id"];
          }
        ];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      [_ in never]: never;
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">;

type DefaultSchema = DatabaseWithoutInternals[Extract<
  keyof Database,
  "public"
>];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
      DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] &
      DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
      Row: infer R;
    }
    ? R
    : never
  : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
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
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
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
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
  ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
  : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never;

export const Constants = {
  public: {
    Enums: {},
  },
  notebook: {
    Enums: {},
  },
} as const;
