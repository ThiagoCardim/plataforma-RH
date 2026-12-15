// Initial schema contract. Regenerate with Supabase CLI after applying migrations.
type Table<Row> = {
  Row: Row;
  Insert: Partial<Row>;
  Update: Partial<Row>;
  Relationships: [];
};
export type Database = {
  youcon_people: {
    Tables: {
      person_records: Table<{
        organization_id: string;
        id: string;
        code: string;
        full_name: string;
        display_name: string;
        email: string;
        phone: string;
        personal: Record<string, string>;
        contact: Record<string, string>;
        bank: Record<string, string>;
        custom_fields: Record<string, string>;
        created_at: string;
      }>;
      person_contracts: Table<{
        organization_id: string;
        id: string;
        person_id: string;
        contract_type: "clt" | "intern" | "pj";
        start_date: string;
        end_date: string | null;
        department: string;
        position: string;
        unit_name: string;
        leader_id: string | null;
        detail: string;
        terms: Record<string, string>;
        created_at: string;
      }>;
      registry_settings: Table<{
        organization_id: string;
        category: "sectors" | "positions" | "units" | "fields" | "documents" | "categories";
        id: string;
        name: string;
        active: boolean;
        options: Record<string, unknown>;
      }>;
      organizations: Table<{
        id: string;
        name: string;
        slug: string;
        created_at: string;
      }>;
      profiles: Table<{
        user_id: string;
        display_name: string | null;
        created_at: string;
      }>;
      memberships: Table<{
        id: string;
        organization_id: string;
        user_id: string;
        contract_type: "clt" | "intern" | "pj";
        active: boolean;
        created_at: string;
      }>;
      roles: Table<{ code: string; label: string }>;
      permissions: Table<{ code: string; description: string }>;
      role_permissions: Table<{ role_code: string; permission_code: string }>;
      membership_roles: Table<{
        membership_id: string;
        user_id: string;
        role_code: string;
      }>;
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};
