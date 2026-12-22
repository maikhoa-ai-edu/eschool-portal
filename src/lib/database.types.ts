export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  graphql_public: {
    Tables: {
      [_ in never]: never
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      graphql: {
        Args: {
          extensions?: Json
          operationName?: string
          query?: string
          variables?: Json
        }
        Returns: Json
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
  public: {
    Tables: {
      album_items: {
        Row: {
          album_id: string
          caption: string | null
          media_id: string
          sort_order: number
        }
        Insert: {
          album_id: string
          caption?: string | null
          media_id: string
          sort_order?: number
        }
        Update: {
          album_id?: string
          caption?: string | null
          media_id?: string
          sort_order?: number
        }
        Relationships: [
          {
            foreignKeyName: "album_items_album_id_fkey"
            columns: ["album_id"]
            isOneToOne: false
            referencedRelation: "albums"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "album_items_media_id_fkey"
            columns: ["media_id"]
            isOneToOne: false
            referencedRelation: "media"
            referencedColumns: ["id"]
          },
        ]
      }
      albums: {
        Row: {
          cover_media_id: string | null
          created_at: string
          created_by: string | null
          description: string | null
          event_date: string | null
          id: string
          published_at: string | null
          slug: string
          status: string
          title: string
          updated_at: string
        }
        Insert: {
          cover_media_id?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          event_date?: string | null
          id?: string
          published_at?: string | null
          slug: string
          status?: string
          title: string
          updated_at?: string
        }
        Update: {
          cover_media_id?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          event_date?: string | null
          id?: string
          published_at?: string | null
          slug?: string
          status?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "albums_cover_media_id_fkey"
            columns: ["cover_media_id"]
            isOneToOne: false
            referencedRelation: "media"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "albums_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      announcements: {
        Row: {
          content: string
          created_at: string
          created_by: string | null
          expires_at: string | null
          group_id: string | null
          id: string
          is_pinned: boolean
          priority: string
          published_at: string | null
          status: string
          title: string
          updated_at: string
        }
        Insert: {
          content?: string
          created_at?: string
          created_by?: string | null
          expires_at?: string | null
          group_id?: string | null
          id?: string
          is_pinned?: boolean
          priority?: string
          published_at?: string | null
          status?: string
          title: string
          updated_at?: string
        }
        Update: {
          content?: string
          created_at?: string
          created_by?: string | null
          expires_at?: string | null
          group_id?: string | null
          id?: string
          is_pinned?: boolean
          priority?: string
          published_at?: string | null
          status?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "announcements_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "announcements_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "content_groups"
            referencedColumns: ["id"]
          },
        ]
      }
      app_meta: {
        Row: {
          key: string
          updated_at: string
          value: string
        }
        Insert: {
          key: string
          updated_at?: string
          value: string
        }
        Update: {
          key?: string
          updated_at?: string
          value?: string
        }
        Relationships: []
      }
      audit_logs: {
        Row: {
          action: string
          actor_id: string | null
          actor_role: string | null
          changed_fields: string[] | null
          id: number
          occurred_at: string
          record_id: string | null
          summary: string | null
          table_name: string
        }
        Insert: {
          action: string
          actor_id?: string | null
          actor_role?: string | null
          changed_fields?: string[] | null
          id?: never
          occurred_at?: string
          record_id?: string | null
          summary?: string | null
          table_name: string
        }
        Update: {
          action?: string
          actor_id?: string | null
          actor_role?: string | null
          changed_fields?: string[] | null
          id?: never
          occurred_at?: string
          record_id?: string | null
          summary?: string | null
          table_name?: string
        }
        Relationships: [
          {
            foreignKeyName: "audit_logs_actor_id_fkey"
            columns: ["actor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      chat_groups: {
        Row: {
          created_at: string
          id: string
          last_message_at: string | null
          name: string
          owner_id: string | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          id?: string
          last_message_at?: string | null
          name: string
          owner_id?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          last_message_at?: string | null
          name?: string
          owner_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "chat_groups_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      chat_inspections: {
        Row: {
          created_at: string
          group_id: string | null
          id: string
          reason: string
          title: string
          viewer_id: string | null
        }
        Insert: {
          created_at?: string
          group_id?: string | null
          id?: string
          reason: string
          title: string
          viewer_id?: string | null
        }
        Update: {
          created_at?: string
          group_id?: string | null
          id?: string
          reason?: string
          title?: string
          viewer_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "chat_inspections_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "chat_groups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chat_inspections_viewer_id_fkey"
            columns: ["viewer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      chat_members: {
        Row: {
          group_id: string
          joined_at: string
          last_read_at: string
          user_id: string
        }
        Insert: {
          group_id: string
          joined_at?: string
          last_read_at?: string
          user_id: string
        }
        Update: {
          group_id?: string
          joined_at?: string
          last_read_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "chat_members_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "chat_groups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chat_members_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      chat_messages: {
        Row: {
          content: string
          created_at: string
          group_id: string
          id: string
          recalled_at: string | null
          reply_to: string | null
          sender_id: string | null
          sender_name: string
        }
        Insert: {
          content?: string
          created_at?: string
          group_id: string
          id?: string
          recalled_at?: string | null
          reply_to?: string | null
          sender_id?: string | null
          sender_name?: string
        }
        Update: {
          content?: string
          created_at?: string
          group_id?: string
          id?: string
          recalled_at?: string | null
          reply_to?: string | null
          sender_id?: string | null
          sender_name?: string
        }
        Relationships: [
          {
            foreignKeyName: "chat_messages_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "chat_groups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chat_messages_reply_to_fkey"
            columns: ["reply_to"]
            isOneToOne: false
            referencedRelation: "chat_messages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chat_messages_sender_id_fkey"
            columns: ["sender_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      chat_preferences: {
        Row: {
          hide_online: boolean
          updated_at: string
          user_id: string
        }
        Insert: {
          hide_online?: boolean
          updated_at?: string
          user_id: string
        }
        Update: {
          hide_online?: boolean
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "chat_preferences_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      content_groups: {
        Row: {
          created_at: string
          id: string
          name: string
          parent_id: string | null
          scope: string
          sort_order: number
        }
        Insert: {
          created_at?: string
          id?: string
          name: string
          parent_id?: string | null
          scope: string
          sort_order?: number
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          parent_id?: string | null
          scope?: string
          sort_order?: number
        }
        Relationships: [
          {
            foreignKeyName: "content_groups_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "content_groups"
            referencedColumns: ["id"]
          },
        ]
      }
      contests: {
        Row: {
          created_at: string
          id: string
          tag_id: string
          title: string
          updated_at: string
          vote_ends_at: string | null
        }
        Insert: {
          created_at?: string
          id?: string
          tag_id: string
          title: string
          updated_at?: string
          vote_ends_at?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          tag_id?: string
          title?: string
          updated_at?: string
          vote_ends_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "contests_tag_id_fkey"
            columns: ["tag_id"]
            isOneToOne: true
            referencedRelation: "news_tags"
            referencedColumns: ["id"]
          },
        ]
      }
      documents: {
        Row: {
          created_at: string
          created_by: string | null
          document_number: string | null
          document_type: string
          download_count: number
          effective_date: string | null
          excerpt: string | null
          file_name: string
          file_path: string
          file_size: number
          folder_id: string | null
          id: string
          is_featured: boolean
          issue_date: string | null
          issuing_authority: string | null
          mime_type: string
          published_at: string | null
          search_vector: unknown
          signer: string | null
          status: string
          title: string
          updated_at: string
          view_count: number
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          document_number?: string | null
          document_type: string
          download_count?: number
          effective_date?: string | null
          excerpt?: string | null
          file_name: string
          file_path: string
          file_size: number
          folder_id?: string | null
          id?: string
          is_featured?: boolean
          issue_date?: string | null
          issuing_authority?: string | null
          mime_type: string
          published_at?: string | null
          search_vector?: unknown
          signer?: string | null
          status?: string
          title: string
          updated_at?: string
          view_count?: number
        }
        Update: {
          created_at?: string
          created_by?: string | null
          document_number?: string | null
          document_type?: string
          download_count?: number
          effective_date?: string | null
          excerpt?: string | null
          file_name?: string
          file_path?: string
          file_size?: number
          folder_id?: string | null
          id?: string
          is_featured?: boolean
          issue_date?: string | null
          issuing_authority?: string | null
          mime_type?: string
          published_at?: string | null
          search_vector?: unknown
          signer?: string | null
          status?: string
          title?: string
          updated_at?: string
          view_count?: number
        }
        Relationships: [
          {
            foreignKeyName: "documents_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "documents_folder_id_fkey"
            columns: ["folder_id"]
            isOneToOne: false
            referencedRelation: "content_groups"
            referencedColumns: ["id"]
          },
        ]
      }
      exam_candidates: {
        Row: {
          candidate_number: string
          class_name: string
          exam_id: string
          full_name: string
          grade: number
          id: string
          rooms: Json
          sort_order: number
        }
        Insert: {
          candidate_number?: string
          class_name: string
          exam_id: string
          full_name: string
          grade: number
          id?: string
          rooms?: Json
          sort_order?: number
        }
        Update: {
          candidate_number?: string
          class_name?: string
          exam_id?: string
          full_name?: string
          grade?: number
          id?: string
          rooms?: Json
          sort_order?: number
        }
        Relationships: [
          {
            foreignKeyName: "exam_candidates_exam_id_fkey"
            columns: ["exam_id"]
            isOneToOne: false
            referencedRelation: "exams"
            referencedColumns: ["id"]
          },
        ]
      }
      exam_sessions: {
        Row: {
          duration_minutes: number | null
          end_time: string | null
          exam_date: string
          exam_id: string
          grade: number
          id: string
          note: string
          open_time: string | null
          period: string
          start_time: string | null
          subject: string
        }
        Insert: {
          duration_minutes?: number | null
          end_time?: string | null
          exam_date: string
          exam_id: string
          grade: number
          id?: string
          note?: string
          open_time?: string | null
          period?: string
          start_time?: string | null
          subject: string
        }
        Update: {
          duration_minutes?: number | null
          end_time?: string | null
          exam_date?: string
          exam_id?: string
          grade?: number
          id?: string
          note?: string
          open_time?: string | null
          period?: string
          start_time?: string | null
          subject?: string
        }
        Relationships: [
          {
            foreignKeyName: "exam_sessions_exam_id_fkey"
            columns: ["exam_id"]
            isOneToOne: false
            referencedRelation: "exams"
            referencedColumns: ["id"]
          },
        ]
      }
      exams: {
        Row: {
          created_at: string
          id: string
          note: string
          status: string
          title: string
          updated_at: string
          visible_until: string | null
        }
        Insert: {
          created_at?: string
          id?: string
          note?: string
          status?: string
          title: string
          updated_at?: string
          visible_until?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          note?: string
          status?: string
          title?: string
          updated_at?: string
          visible_until?: string | null
        }
        Relationships: []
      }
      homepage_slides: {
        Row: {
          created_at: string
          created_by: string | null
          id: string
          image_path: string
          is_active: boolean
          link_url: string | null
          sort_order: number
          subtitle: string | null
          title: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          id?: string
          image_path: string
          is_active?: boolean
          link_url?: string | null
          sort_order?: number
          subtitle?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          id?: string
          image_path?: string
          is_active?: boolean
          link_url?: string | null
          sort_order?: number
          subtitle?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "homepage_slides_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      invitations: {
        Row: {
          accepted_at: string | null
          created_at: string
          email: string
          expires_at: string
          id: string
          invited_by: string | null
          role: string
          token: string
        }
        Insert: {
          accepted_at?: string | null
          created_at?: string
          email: string
          expires_at?: string
          id?: string
          invited_by?: string | null
          role: string
          token?: string
        }
        Update: {
          accepted_at?: string | null
          created_at?: string
          email?: string
          expires_at?: string
          id?: string
          invited_by?: string | null
          role?: string
          token?: string
        }
        Relationships: [
          {
            foreignKeyName: "invitations_invited_by_fkey"
            columns: ["invited_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      media: {
        Row: {
          alt_text: string | null
          created_at: string
          created_by: string | null
          file_path: string
          file_size: number
          height: number | null
          id: string
          mime_type: string
          title: string
          width: number | null
        }
        Insert: {
          alt_text?: string | null
          created_at?: string
          created_by?: string | null
          file_path: string
          file_size: number
          height?: number | null
          id?: string
          mime_type: string
          title: string
          width?: number | null
        }
        Update: {
          alt_text?: string | null
          created_at?: string
          created_by?: string | null
          file_path?: string
          file_size?: number
          height?: number | null
          id?: string
          mime_type?: string
          title?: string
          width?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "media_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      menu_items: {
        Row: {
          icon: string | null
          id: string
          image_path: string | null
          is_active: boolean
          menu_id: string
          open_in_new_tab: boolean
          parent_id: string | null
          sort_order: number
          title: string
          updated_at: string
          url: string
        }
        Insert: {
          icon?: string | null
          id?: string
          image_path?: string | null
          is_active?: boolean
          menu_id: string
          open_in_new_tab?: boolean
          parent_id?: string | null
          sort_order?: number
          title: string
          updated_at?: string
          url: string
        }
        Update: {
          icon?: string | null
          id?: string
          image_path?: string | null
          is_active?: boolean
          menu_id?: string
          open_in_new_tab?: boolean
          parent_id?: string | null
          sort_order?: number
          title?: string
          updated_at?: string
          url?: string
        }
        Relationships: [
          {
            foreignKeyName: "menu_items_menu_id_fkey"
            columns: ["menu_id"]
            isOneToOne: false
            referencedRelation: "menus"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "menu_items_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "menu_items"
            referencedColumns: ["id"]
          },
        ]
      }
      menus: {
        Row: {
          code: string
          id: string
          is_active: boolean
          location: string
          name: string
          updated_at: string
        }
        Insert: {
          code: string
          id?: string
          is_active?: boolean
          location?: string
          name: string
          updated_at?: string
        }
        Update: {
          code?: string
          id?: string
          is_active?: boolean
          location?: string
          name?: string
          updated_at?: string
        }
        Relationships: []
      }
      module_settings: {
        Row: {
          is_enabled: boolean
          module_key: string
          updated_at: string
        }
        Insert: {
          is_enabled?: boolean
          module_key: string
          updated_at?: string
        }
        Update: {
          is_enabled?: boolean
          module_key?: string
          updated_at?: string
        }
        Relationships: []
      }
      news: {
        Row: {
          author_class: string | null
          author_id: string
          author_name: string | null
          category_id: string
          content: string
          created_at: string
          display_style: string
          excerpt: string | null
          id: string
          is_featured: boolean
          published_at: string | null
          published_by: string | null
          review_note: string | null
          search_vector: unknown
          show_on_slider: boolean
          slug: string
          source_name: string | null
          source_url: string | null
          status: string
          thumbnail_url: string | null
          title: string
          updated_at: string
          view_count: number
        }
        Insert: {
          author_class?: string | null
          author_id: string
          author_name?: string | null
          category_id: string
          content?: string
          created_at?: string
          display_style?: string
          excerpt?: string | null
          id?: string
          is_featured?: boolean
          published_at?: string | null
          published_by?: string | null
          review_note?: string | null
          search_vector?: unknown
          show_on_slider?: boolean
          slug: string
          source_name?: string | null
          source_url?: string | null
          status?: string
          thumbnail_url?: string | null
          title: string
          updated_at?: string
          view_count?: number
        }
        Update: {
          author_class?: string | null
          author_id?: string
          author_name?: string | null
          category_id?: string
          content?: string
          created_at?: string
          display_style?: string
          excerpt?: string | null
          id?: string
          is_featured?: boolean
          published_at?: string | null
          published_by?: string | null
          review_note?: string | null
          search_vector?: unknown
          show_on_slider?: boolean
          slug?: string
          source_name?: string | null
          source_url?: string | null
          status?: string
          thumbnail_url?: string | null
          title?: string
          updated_at?: string
          view_count?: number
        }
        Relationships: [
          {
            foreignKeyName: "news_author_id_fkey"
            columns: ["author_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "news_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "news_categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "news_published_by_fkey"
            columns: ["published_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      news_categories: {
        Row: {
          created_at: string
          description: string | null
          id: string
          is_active: boolean
          name: string
          parent_id: string | null
          slug: string
          sort_order: number
          updated_at: string
        }
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          name: string
          parent_id?: string | null
          slug: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          name?: string
          parent_id?: string | null
          slug?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "news_categories_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "news_categories"
            referencedColumns: ["id"]
          },
        ]
      }
      news_comment_likes: {
        Row: {
          comment_id: string
          created_at: string
          user_id: string
        }
        Insert: {
          comment_id: string
          created_at?: string
          user_id: string
        }
        Update: {
          comment_id?: string
          created_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "news_comment_likes_comment_id_fkey"
            columns: ["comment_id"]
            isOneToOne: false
            referencedRelation: "news_comments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "news_comment_likes_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      news_comments: {
        Row: {
          author_name: string
          content: string
          created_at: string
          id: string
          moderated_at: string | null
          moderated_by: string | null
          news_id: string
          parent_id: string | null
          status: string
          user_id: string | null
        }
        Insert: {
          author_name: string
          content: string
          created_at?: string
          id?: string
          moderated_at?: string | null
          moderated_by?: string | null
          news_id: string
          parent_id?: string | null
          status?: string
          user_id?: string | null
        }
        Update: {
          author_name?: string
          content?: string
          created_at?: string
          id?: string
          moderated_at?: string | null
          moderated_by?: string | null
          news_id?: string
          parent_id?: string | null
          status?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "news_comments_moderated_by_fkey"
            columns: ["moderated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "news_comments_news_id_fkey"
            columns: ["news_id"]
            isOneToOne: false
            referencedRelation: "news"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "news_comments_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "news_comments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "news_comments_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      news_reactions: {
        Row: {
          created_at: string
          news_id: string
          reaction: string
          user_id: string
        }
        Insert: {
          created_at?: string
          news_id: string
          reaction: string
          user_id: string
        }
        Update: {
          created_at?: string
          news_id?: string
          reaction?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "news_reactions_news_id_fkey"
            columns: ["news_id"]
            isOneToOne: false
            referencedRelation: "news"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "news_reactions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      news_tag_map: {
        Row: {
          news_id: string
          tag_id: string
        }
        Insert: {
          news_id: string
          tag_id: string
        }
        Update: {
          news_id?: string
          tag_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "news_tag_map_news_id_fkey"
            columns: ["news_id"]
            isOneToOne: false
            referencedRelation: "news"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "news_tag_map_tag_id_fkey"
            columns: ["tag_id"]
            isOneToOne: false
            referencedRelation: "news_tags"
            referencedColumns: ["id"]
          },
        ]
      }
      news_tags: {
        Row: {
          created_at: string
          id: string
          name: string
          slug: string
        }
        Insert: {
          created_at?: string
          id?: string
          name: string
          slug: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          slug?: string
        }
        Relationships: []
      }
      org_members: {
        Row: {
          avatar_path: string | null
          created_at: string
          full_name: string
          id: string
          is_visible: boolean
          position: string | null
          qualification: string | null
          sort_order: number
          start_year: number | null
          subjects: string | null
          unit_id: string
          updated_at: string
        }
        Insert: {
          avatar_path?: string | null
          created_at?: string
          full_name: string
          id?: string
          is_visible?: boolean
          position?: string | null
          qualification?: string | null
          sort_order?: number
          start_year?: number | null
          subjects?: string | null
          unit_id: string
          updated_at?: string
        }
        Update: {
          avatar_path?: string | null
          created_at?: string
          full_name?: string
          id?: string
          is_visible?: boolean
          position?: string | null
          qualification?: string | null
          sort_order?: number
          start_year?: number | null
          subjects?: string | null
          unit_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "org_members_unit_id_fkey"
            columns: ["unit_id"]
            isOneToOne: false
            referencedRelation: "org_units"
            referencedColumns: ["id"]
          },
        ]
      }
      org_units: {
        Row: {
          created_at: string
          description: string | null
          id: string
          name: string
          sort_order: number
          updated_at: string
        }
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          name: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          name?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      pages: {
        Row: {
          content: string
          created_at: string
          created_by: string | null
          excerpt: string | null
          featured_image_url: string | null
          id: string
          landing: Json
          meta_description: string | null
          meta_title: string | null
          no_index: boolean
          parent_id: string | null
          published_at: string | null
          slug: string
          sort_order: number
          status: string
          template: string
          title: string
          updated_at: string
        }
        Insert: {
          content?: string
          created_at?: string
          created_by?: string | null
          excerpt?: string | null
          featured_image_url?: string | null
          id?: string
          landing?: Json
          meta_description?: string | null
          meta_title?: string | null
          no_index?: boolean
          parent_id?: string | null
          published_at?: string | null
          slug: string
          sort_order?: number
          status?: string
          template?: string
          title: string
          updated_at?: string
        }
        Update: {
          content?: string
          created_at?: string
          created_by?: string | null
          excerpt?: string | null
          featured_image_url?: string | null
          id?: string
          landing?: Json
          meta_description?: string | null
          meta_title?: string | null
          no_index?: boolean
          parent_id?: string | null
          published_at?: string | null
          slug?: string
          sort_order?: number
          status?: string
          template?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "pages_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pages_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "pages"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          email: string
          full_name: string
          id: string
          is_active: boolean
          must_change_password: boolean
          phone: string | null
          role: string | null
          updated_at: string
        }
        Insert: {
          avatar_url?: string | null
          created_at?: string
          email: string
          full_name: string
          id: string
          is_active?: boolean
          must_change_password?: boolean
          phone?: string | null
          role?: string | null
          updated_at?: string
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          email?: string
          full_name?: string
          id?: string
          is_active?: boolean
          must_change_password?: boolean
          phone?: string | null
          role?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      resources: {
        Row: {
          created_at: string
          created_by: string | null
          description: string | null
          id: string
          is_active: boolean
          kind: string
          sort_order: number
          title: string
          updated_at: string
          url: string
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          is_active?: boolean
          kind?: string
          sort_order?: number
          title: string
          updated_at?: string
          url: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          is_active?: boolean
          kind?: string
          sort_order?: number
          title?: string
          updated_at?: string
          url?: string
        }
        Relationships: [
          {
            foreignKeyName: "resources_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      role_permissions: {
        Row: {
          permission: string
          role: string
        }
        Insert: {
          permission: string
          role: string
        }
        Update: {
          permission?: string
          role?: string
        }
        Relationships: []
      }
      site_settings: {
        Row: {
          is_public: boolean
          key: string
          updated_at: string
          updated_by: string | null
          value: Json
        }
        Insert: {
          is_public?: boolean
          key: string
          updated_at?: string
          updated_by?: string | null
          value?: Json
        }
        Update: {
          is_public?: boolean
          key?: string
          updated_at?: string
          updated_by?: string | null
          value?: Json
        }
        Relationships: [
          {
            foreignKeyName: "site_settings_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      site_visits_daily: {
        Row: {
          day: string
          visits: number
        }
        Insert: {
          day: string
          visits?: number
        }
        Update: {
          day?: string
          visits?: number
        }
        Relationships: []
      }
      topics: {
        Row: {
          badge: string | null
          created_at: string
          created_by: string | null
          hero_color: string | null
          hero_image: string | null
          id: string
          meta_description: string | null
          meta_title: string | null
          no_index: boolean
          published_at: string | null
          quote_author: string | null
          quote_text: string | null
          sections: Json
          slug: string
          sort_order: number
          status: string
          summary: string | null
          title: string
          updated_at: string
        }
        Insert: {
          badge?: string | null
          created_at?: string
          created_by?: string | null
          hero_color?: string | null
          hero_image?: string | null
          id?: string
          meta_description?: string | null
          meta_title?: string | null
          no_index?: boolean
          published_at?: string | null
          quote_author?: string | null
          quote_text?: string | null
          sections?: Json
          slug: string
          sort_order?: number
          status?: string
          summary?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          badge?: string | null
          created_at?: string
          created_by?: string | null
          hero_color?: string | null
          hero_image?: string | null
          id?: string
          meta_description?: string | null
          meta_title?: string | null
          no_index?: boolean
          published_at?: string | null
          quote_author?: string | null
          quote_text?: string | null
          sections?: Json
          slug?: string
          sort_order?: number
          status?: string
          summary?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "topics_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      videos: {
        Row: {
          created_at: string
          created_by: string | null
          description: string | null
          id: string
          is_active: boolean
          sort_order: number
          title: string
          updated_at: string
          url: string
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          is_active?: boolean
          sort_order?: number
          title: string
          updated_at?: string
          url: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          is_active?: boolean
          sort_order?: number
          title?: string
          updated_at?: string
          url?: string
        }
        Relationships: [
          {
            foreignKeyName: "videos_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      work_plan_items: {
        Row: {
          assignee: string
          content: string
          event_date: string | null
          event_end_date: string | null
          id: string
          is_important: boolean
          plan_id: string
          sort_order: number
          time_text: string
        }
        Insert: {
          assignee?: string
          content: string
          event_date?: string | null
          event_end_date?: string | null
          id?: string
          is_important?: boolean
          plan_id: string
          sort_order?: number
          time_text?: string
        }
        Update: {
          assignee?: string
          content?: string
          event_date?: string | null
          event_end_date?: string | null
          id?: string
          is_important?: boolean
          plan_id?: string
          sort_order?: number
          time_text?: string
        }
        Relationships: [
          {
            foreignKeyName: "work_plan_items_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "work_plans"
            referencedColumns: ["id"]
          },
        ]
      }
      work_plans: {
        Row: {
          created_at: string
          created_by: string | null
          file_name: string | null
          file_path: string | null
          id: string
          month: number
          note: string | null
          status: string
          title: string
          updated_at: string
          year: number
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          file_name?: string | null
          file_path?: string | null
          id?: string
          month: number
          note?: string | null
          status?: string
          title: string
          updated_at?: string
          year: number
        }
        Update: {
          created_at?: string
          created_by?: string | null
          file_name?: string | null
          file_path?: string | null
          id?: string
          month?: number
          note?: string | null
          status?: string
          title?: string
          updated_at?: string
          year?: number
        }
        Relationships: [
          {
            foreignKeyName: "work_plans_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      exam_classes: {
        Row: {
          candidate_count: number | null
          class_name: string | null
          exam_id: string | null
          grade: number | null
        }
        Relationships: [
          {
            foreignKeyName: "exam_candidates_exam_id_fkey"
            columns: ["exam_id"]
            isOneToOne: false
            referencedRelation: "exams"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Functions: {
      bootstrap_super_admin: {
        Args: { p_install_code: string }
        Returns: undefined
      }
      chat_group_members: {
        Args: { p_group: string }
        Returns: {
          avatar_url: string
          full_name: string
          joined_at: string
          last_read_at: string
          role: string
          user_id: string
        }[]
      }
      chat_groups_for_inspection: {
        Args: never
        Returns: {
          created_at: string
          id: string
          last_message_at: string
          member_count: number
          name: string
          owner_name: string
        }[]
      }
      chat_unread_total: { Args: never; Returns: number }
      complete_install: { Args: never; Returns: undefined }
      contest_entries: {
        Args: { p_contest: string }
        Returns: {
          author_class: string
          author_name: string
          comment_count: number
          excerpt: string
          id: string
          published_at: string
          reactions: Json
          slug: string
          thumbnail_url: string
          title: string
          total_reactions: number
        }[]
      }
      create_chat_group: {
        Args: { p_member_ids?: string[]; p_name: string }
        Returns: string
      }
      create_staff_account: {
        Args: { p_email: string; p_full_name: string; p_role: string }
        Returns: Json
      }
      current_user_role: { Args: never; Returns: string }
      export_backup: { Args: never; Returns: Json }
      get_install_status: { Args: never; Returns: Json }
      get_schema_version: { Args: never; Returns: string }
      get_system_health: { Args: never; Returns: Json }
      get_visit_stats: { Args: never; Returns: Json }
      has_permission: { Args: { p_permission: string }; Returns: boolean }
      increment_document_download: {
        Args: { p_document_id: string }
        Returns: undefined
      }
      increment_document_view: {
        Args: { p_document_id: string }
        Returns: undefined
      }
      increment_news_view: { Args: { p_news_id: string }; Returns: undefined }
      inspect_chat_group: {
        Args: { p_group: string; p_reason: string }
        Returns: {
          content: string
          created_at: string
          id: string
          recalled_at: string
          sender_name: string
        }[]
      }
      invite_chat_members: {
        Args: { p_group: string; p_user_ids: string[] }
        Returns: number
      }
      is_staff: { Args: never; Returns: boolean }
      list_accounts: {
        Args: never
        Returns: {
          created_at: string
          email: string
          full_name: string
          id: string
          is_active: boolean
          last_sign_in_at: string
          role: string
        }[]
      }
      mark_chat_read: { Args: { p_group: string }; Returns: undefined }
      my_chat_groups: {
        Args: never
        Returns: {
          id: string
          last_content: string
          last_message_at: string
          last_recalled: boolean
          last_sender_name: string
          member_count: number
          name: string
          owner_id: string
          unread: number
        }[]
      }
      news_comment_like_counts: {
        Args: { p_news: string }
        Returns: {
          comment_id: string
          total: number
        }[]
      }
      news_is_contest_entry: { Args: { p_news: string }; Returns: boolean }
      news_reaction_counts: {
        Args: { p_news_ids: string[] }
        Returns: {
          news_id: string
          reaction: string
          total: number
        }[]
      }
      recall_chat_message: { Args: { p_message: string }; Returns: undefined }
      record_visit: { Args: never; Returns: undefined }
      remove_chat_member: {
        Args: { p_group: string; p_user: string }
        Returns: undefined
      }
      reset_staff_password: { Args: { p_user_id: string }; Returns: Json }
      restore_backup: { Args: { p_backup: Json }; Returns: Json }
      search_chat_staff: {
        Args: { p_query?: string }
        Returns: {
          email: string
          full_name: string
          id: string
          role: string
        }[]
      }
      search_news: {
        Args: { p_limit?: number; p_offset?: number; p_query: string }
        Returns: {
          author_class: string | null
          author_id: string
          author_name: string | null
          category_id: string
          content: string
          created_at: string
          display_style: string
          excerpt: string | null
          id: string
          is_featured: boolean
          published_at: string | null
          published_by: string | null
          review_note: string | null
          search_vector: unknown
          show_on_slider: boolean
          slug: string
          source_name: string | null
          source_url: string | null
          status: string
          thumbnail_url: string | null
          title: string
          updated_at: string
          view_count: number
        }[]
        SetofOptions: {
          from: "*"
          to: "news"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      transfer_chat_owner: {
        Args: { p_group: string; p_user: string }
        Returns: undefined
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {},
  },
} as const

