export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  public: {
    Tables: {
      rooms: {
        Row: {
          id: string;
          room_code: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          room_code: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          room_code?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      sheet_musics: {
        Row: {
          id: string;
          room_id: string;
          file_path: string;
          title: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          room_id: string;
          file_path: string;
          title: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          room_id?: string;
          file_path?: string;
          title?: string;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "sheet_musics_room_id_fkey";
            columns: ["room_id"];
            isOneToOne: true;
            referencedRelation: "rooms";
            referencedColumns: ["id"];
          },
        ];
      };
      audio_files: {
        Row: {
          id: string;
          room_id: string;
          file_path: string;
          title: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          room_id: string;
          file_path: string;
          title: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          room_id?: string;
          file_path?: string;
          title?: string;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "audio_files_room_id_fkey";
            columns: ["room_id"];
            isOneToOne: true;
            referencedRelation: "rooms";
            referencedColumns: ["id"];
          },
        ];
      };
      sections: {
        Row: {
          id: string;
          room_id: string;
          title: string;
          start_seconds: number;
          sheet_page: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          room_id: string;
          title: string;
          start_seconds: number;
          sheet_page: number;
          created_at?: string;
        };
        Update: {
          id?: string;
          room_id?: string;
          title?: string;
          start_seconds?: number;
          sheet_page?: number;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "sections_room_id_fkey";
            columns: ["room_id"];
            isOneToOne: false;
            referencedRelation: "rooms";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};
