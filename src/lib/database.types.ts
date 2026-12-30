export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "17.2"
  }
  public: {
    Tables: {
      audit_logs: {
        Row: {
          action: string
          actor_id: string | null
          created_at: string
          details: NonNullable<Json>
          entity_id: string | null
          entity_type: string
          id: number
          ip_address: unknown
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_id?: string | null
          created_at?: string
          details?: NonNullable<Json>
          entity_id?: string | null
          entity_type: string
          id?: never
          ip_address?: unknown
        }
        Update: {
          action?: string
          actor_id?: string | null
          created_at?: string
          details?: NonNullable<Json>
          entity_id?: string | null
          entity_type?: string
          id?: never
          ip_address?: unknown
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
      cart_items: {
        Row: {
          added_by: string
          cart_id: string
          created_at: string
          id: string
          is_removed: boolean
          product_id: string
          quantity: number
          removed_at: string | null
          removed_by: string | null
          unit_price: number
        }
        ComputedFields: never
        Insert: {
          added_by: string
          cart_id: string
          created_at?: string
          id?: string
          is_removed?: boolean
          product_id: string
          quantity: number
          removed_at?: string | null
          removed_by?: string | null
          unit_price: number
        }
        Update: {
          added_by?: string
          cart_id?: string
          created_at?: string
          id?: string
          is_removed?: boolean
          product_id?: string
          quantity?: number
          removed_at?: string | null
          removed_by?: string | null
          unit_price?: number
        }
        Relationships: [
          {
            foreignKeyName: "cart_items_added_by_fkey"
            columns: ["added_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cart_items_cart_id_fkey"
            columns: ["cart_id"]
            isOneToOne: false
            referencedRelation: "carts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cart_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cart_items_removed_by_fkey"
            columns: ["removed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      cart_removal_requests: {
        Row: {
          cart_id: string
          cart_item_id: string
          created_at: string
          id: string
          reason: string
          requested_by: string
          review_note: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          status: Database["public"]["Enums"]["removal_request_status"]
        }
        ComputedFields: never
        Insert: {
          cart_id: string
          cart_item_id: string
          created_at?: string
          id?: string
          reason: string
          requested_by: string
          review_note?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: Database["public"]["Enums"]["removal_request_status"]
        }
        Update: {
          cart_id?: string
          cart_item_id?: string
          created_at?: string
          id?: string
          reason?: string
          requested_by?: string
          review_note?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: Database["public"]["Enums"]["removal_request_status"]
        }
        Relationships: [
          {
            foreignKeyName: "cart_removal_requests_cart_id_fkey"
            columns: ["cart_id"]
            isOneToOne: false
            referencedRelation: "carts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cart_removal_requests_cart_item_id_fkey"
            columns: ["cart_item_id"]
            isOneToOne: false
            referencedRelation: "cart_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cart_removal_requests_requested_by_fkey"
            columns: ["requested_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cart_removal_requests_reviewed_by_fkey"
            columns: ["reviewed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      carts: {
        Row: {
          cashier_id: string
          created_at: string
          customer_name: string | null
          device_id: string | null
          id: string
          notes: string | null
          status: Database["public"]["Enums"]["cart_status"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          cashier_id: string
          created_at?: string
          customer_name?: string | null
          device_id?: string | null
          id?: string
          notes?: string | null
          status?: Database["public"]["Enums"]["cart_status"]
          updated_at?: string
        }
        Update: {
          cashier_id?: string
          created_at?: string
          customer_name?: string | null
          device_id?: string | null
          id?: string
          notes?: string | null
          status?: Database["public"]["Enums"]["cart_status"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "carts_cashier_id_fkey"
            columns: ["cashier_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "carts_device_id_fkey"
            columns: ["device_id"]
            isOneToOne: false
            referencedRelation: "checkout_devices"
            referencedColumns: ["id"]
          },
        ]
      }
      cash_sessions: {
        Row: {
          cashier_id: string
          closed_at: string | null
          closing_count: number | null
          expected_cash: number | null
          id: string
          opened_at: string
          opening_float: number
          reviewed_by: string | null
          status: string
          variance: number | null
        }
        ComputedFields: never
        Insert: {
          cashier_id: string
          closed_at?: string | null
          closing_count?: number | null
          expected_cash?: number | null
          id?: string
          opened_at?: string
          opening_float?: number
          reviewed_by?: string | null
          status?: string
          variance?: number | null
        }
        Update: {
          cashier_id?: string
          closed_at?: string | null
          closing_count?: number | null
          expected_cash?: number | null
          id?: string
          opened_at?: string
          opening_float?: number
          reviewed_by?: string | null
          status?: string
          variance?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "cash_sessions_cashier_id_fkey"
            columns: ["cashier_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cash_sessions_reviewed_by_fkey"
            columns: ["reviewed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      categories: {
        Row: {
          created_at: string
          description: string | null
          id: string
          name: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          name: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          name?: string
          updated_at?: string
        }
        Relationships: []
      }
      checkout_devices: {
        Row: {
          assigned_to: string | null
          created_at: string
          device_name: string
          id: string
          is_active: boolean
          last_seen_at: string | null
        }
        ComputedFields: never
        Insert: {
          assigned_to?: string | null
          created_at?: string
          device_name: string
          id?: string
          is_active?: boolean
          last_seen_at?: string | null
        }
        Update: {
          assigned_to?: string | null
          created_at?: string
          device_name?: string
          id?: string
          is_active?: boolean
          last_seen_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "checkout_devices_assigned_to_fkey"
            columns: ["assigned_to"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      inventory: {
        Row: {
          product_id: string
          quantity_on_hand: number
          quantity_reserved: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          product_id: string
          quantity_on_hand?: number
          quantity_reserved?: number
          updated_at?: string
        }
        Update: {
          product_id?: string
          quantity_on_hand?: number
          quantity_reserved?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "inventory_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: true
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      payment_verifications: {
        Row: {
          created_at: string
          decision: Database["public"]["Enums"]["payment_status"]
          evidence_note: string | null
          id: string
          payment_id: string
          provider_reference: string | null
          verified_by: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          decision: Database["public"]["Enums"]["payment_status"]
          evidence_note?: string | null
          id?: string
          payment_id: string
          provider_reference?: string | null
          verified_by: string
        }
        Update: {
          created_at?: string
          decision?: Database["public"]["Enums"]["payment_status"]
          evidence_note?: string | null
          id?: string
          payment_id?: string
          provider_reference?: string | null
          verified_by?: string
        }
        Relationships: [
          {
            foreignKeyName: "payment_verifications_payment_id_fkey"
            columns: ["payment_id"]
            isOneToOne: false
            referencedRelation: "payments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payment_verifications_verified_by_fkey"
            columns: ["verified_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      payments: {
        Row: {
          amount: number
          amount_tendered: number | null
          change_given: number
          confirmed_at: string | null
          confirmed_by: string | null
          created_at: string
          id: string
          method: Database["public"]["Enums"]["payment_method"]
          notes: string | null
          recorded_by: string
          reference: string | null
          sale_id: string
          status: Database["public"]["Enums"]["payment_status"]
        }
        ComputedFields: never
        Insert: {
          amount: number
          amount_tendered?: number | null
          change_given?: number
          confirmed_at?: string | null
          confirmed_by?: string | null
          created_at?: string
          id?: string
          method: Database["public"]["Enums"]["payment_method"]
          notes?: string | null
          recorded_by: string
          reference?: string | null
          sale_id: string
          status?: Database["public"]["Enums"]["payment_status"]
        }
        Update: {
          amount?: number
          amount_tendered?: number | null
          change_given?: number
          confirmed_at?: string | null
          confirmed_by?: string | null
          created_at?: string
          id?: string
          method?: Database["public"]["Enums"]["payment_method"]
          notes?: string | null
          recorded_by?: string
          reference?: string | null
          sale_id?: string
          status?: Database["public"]["Enums"]["payment_status"]
        }
        Relationships: [
          {
            foreignKeyName: "payments_confirmed_by_fkey"
            columns: ["confirmed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payments_recorded_by_fkey"
            columns: ["recorded_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payments_sale_id_fkey"
            columns: ["sale_id"]
            isOneToOne: false
            referencedRelation: "sales"
            referencedColumns: ["id"]
          },
        ]
      }
      product_costs: {
        Row: {
          cost_price: number
          product_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          cost_price?: number
          product_id: string
          updated_at?: string
        }
        Update: {
          cost_price?: number
          product_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "product_costs_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: true
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      products: {
        Row: {
          barcode: string | null
          category_id: string | null
          created_at: string
          created_by: string | null
          description: string | null
          id: string
          image_url: string | null
          name: string
          reorder_level: number
          selling_price: number
          piece_price: number | null
          sku: string
          status: Database["public"]["Enums"]["product_status"]
          supplier_id: string | null
          unit: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          barcode?: string | null
          category_id?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          image_url?: string | null
          name: string
          reorder_level?: number
          selling_price: number
          piece_price?: number | null
          sku: string
          status?: Database["public"]["Enums"]["product_status"]
          supplier_id?: string | null
          unit?: string
          updated_at?: string
        }
        Update: {
          barcode?: string | null
          category_id?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          image_url?: string | null
          name?: string
          reorder_level?: number
          selling_price?: number
          piece_price?: number | null
          sku?: string
          status?: Database["public"]["Enums"]["product_status"]
          supplier_id?: string | null
          unit?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "products_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "products_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "products_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "suppliers"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          full_name: string
          id: string
          is_active: boolean
          phone: string | null
          role: Database["public"]["Enums"]["app_role"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          full_name?: string
          id: string
          is_active?: boolean
          phone?: string | null
          role?: Database["public"]["Enums"]["app_role"]
          updated_at?: string
        }
        Update: {
          created_at?: string
          full_name?: string
          id?: string
          is_active?: boolean
          phone?: string | null
          role?: Database["public"]["Enums"]["app_role"]
          updated_at?: string
        }
        Relationships: []
      }
      refunds: {
        Row: {
          amount: number
          approved_by: string | null
          cash_session_id: string | null
          completed_at: string | null
          created_at: string
          id: string
          payment_id: string | null
          reason: string
          refund_method: Database["public"]["Enums"]["payment_method"] | null
          refund_reference: string | null
          requested_by: string
          review_note: string | null
          reviewed_at: string | null
          sale_id: string
          status: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          approved_by?: string | null
          cash_session_id?: string | null
          completed_at?: string | null
          created_at?: string
          id?: string
          payment_id?: string | null
          reason: string
          refund_method?: Database["public"]["Enums"]["payment_method"] | null
          refund_reference?: string | null
          requested_by: string
          review_note?: string | null
          reviewed_at?: string | null
          sale_id: string
          status?: string
        }
        Update: {
          amount?: number
          approved_by?: string | null
          cash_session_id?: string | null
          completed_at?: string | null
          created_at?: string
          id?: string
          payment_id?: string | null
          reason?: string
          refund_method?: Database["public"]["Enums"]["payment_method"] | null
          refund_reference?: string | null
          requested_by?: string
          review_note?: string | null
          reviewed_at?: string | null
          sale_id?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "refunds_approved_by_fkey"
            columns: ["approved_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "refunds_cash_session_id_fkey"
            columns: ["cash_session_id"]
            isOneToOne: false
            referencedRelation: "cash_sessions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "refunds_payment_id_fkey"
            columns: ["payment_id"]
            isOneToOne: false
            referencedRelation: "payments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "refunds_requested_by_fkey"
            columns: ["requested_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "refunds_sale_id_fkey"
            columns: ["sale_id"]
            isOneToOne: false
            referencedRelation: "sales"
            referencedColumns: ["id"]
          },
        ]
      }
      sale_items: {
        Row: {
          created_at: string
          id: string
          line_total: number
          product_id: string | null
          product_name_snapshot: string
          quantity: number
          sale_id: string
          sku_snapshot: string
          unit_cost: number
          unit_price: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          line_total: number
          product_id?: string | null
          product_name_snapshot: string
          quantity: number
          sale_id: string
          sku_snapshot: string
          unit_cost: number
          unit_price: number
        }
        Update: {
          created_at?: string
          id?: string
          line_total?: number
          product_id?: string | null
          product_name_snapshot?: string
          quantity?: number
          sale_id?: string
          sku_snapshot?: string
          unit_cost?: number
          unit_price?: number
        }
        Relationships: [
          {
            foreignKeyName: "sale_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sale_items_sale_id_fkey"
            columns: ["sale_id"]
            isOneToOne: false
            referencedRelation: "sales"
            referencedColumns: ["id"]
          },
        ]
      }
      sales: {
        Row: {
          cart_id: string | null
          cashier_id: string
          completed_at: string
          cost_total: number
          created_at: string
          discount_total: number
          id: string
          receipt_number: string
          status: Database["public"]["Enums"]["sale_status"]
          subtotal: number
          tax_total: number
          total: number
        }
        ComputedFields: never
        Insert: {
          cart_id?: string | null
          cashier_id: string
          completed_at?: string
          cost_total: number
          created_at?: string
          discount_total?: number
          id?: string
          receipt_number: string
          status?: Database["public"]["Enums"]["sale_status"]
          subtotal: number
          tax_total?: number
          total: number
        }
        Update: {
          cart_id?: string | null
          cashier_id?: string
          completed_at?: string
          cost_total?: number
          created_at?: string
          discount_total?: number
          id?: string
          receipt_number?: string
          status?: Database["public"]["Enums"]["sale_status"]
          subtotal?: number
          tax_total?: number
          total?: number
        }
        Relationships: [
          {
            foreignKeyName: "sales_cart_id_fkey"
            columns: ["cart_id"]
            isOneToOne: true
            referencedRelation: "carts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sales_cashier_id_fkey"
            columns: ["cashier_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      stock_movements: {
        Row: {
          created_at: string
          created_by: string | null
          id: string
          movement_type: string
          product_id: string
          quantity_delta: number
          reason: string
          reference_id: string | null
          reference_type: string | null
          unit_cost: number | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          id?: string
          movement_type: string
          product_id: string
          quantity_delta: number
          reason: string
          reference_id?: string | null
          reference_type?: string | null
          unit_cost?: number | null
        }
        Update: {
          created_at?: string
          created_by?: string | null
          id?: string
          movement_type?: string
          product_id?: string
          quantity_delta?: number
          reason?: string
          reference_id?: string | null
          reference_type?: string | null
          unit_cost?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "stock_movements_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stock_movements_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      stock_reservations: {
        Row: {
          cart_id: string
          created_at: string
          expires_at: string
          id: string
          product_id: string
          quantity: number
          status: Database["public"]["Enums"]["reservation_status"]
        }
        ComputedFields: never
        Insert: {
          cart_id: string
          created_at?: string
          expires_at?: string
          id?: string
          product_id: string
          quantity: number
          status?: Database["public"]["Enums"]["reservation_status"]
        }
        Update: {
          cart_id?: string
          created_at?: string
          expires_at?: string
          id?: string
          product_id?: string
          quantity?: number
          status?: Database["public"]["Enums"]["reservation_status"]
        }
        Relationships: [
          {
            foreignKeyName: "stock_reservations_cart_id_fkey"
            columns: ["cart_id"]
            isOneToOne: false
            referencedRelation: "carts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stock_reservations_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      suppliers: {
        Row: {
          address: string | null
          contact_name: string | null
          created_at: string
          email: string | null
          id: string
          is_active: boolean
          name: string
          notes: string | null
          phone: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          contact_name?: string | null
          created_at?: string
          email?: string | null
          id?: string
          is_active?: boolean
          name: string
          notes?: string | null
          phone?: string | null
          updated_at?: string
        }
        Update: {
          address?: string | null
          contact_name?: string | null
          created_at?: string
          email?: string | null
          id?: string
          is_active?: boolean
          name?: string
          notes?: string | null
          phone?: string | null
          updated_at?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      add_cart_item: {
        Args: { p_cart_id: string; p_product_id: string; p_quantity: number }
        Returns: Json
      }
      adjust_stock: {
        Args: {
          p_product_id: string
          p_quantity_delta: number
          p_reason: string
          p_unit_cost?: number
        }
        Returns: undefined
      }
      cancel_open_cart: { Args: { p_cart_id: string }; Returns: undefined }
      close_cash_session: {
        Args: { p_closing_count: number; p_session_id: string }
        Returns: Json
      }
      create_sale_from_cart: {
        Args: {
          p_amount_tendered?: number
          p_cart_id: string
          p_method: Database["public"]["Enums"]["payment_method"]
          p_notes?: string
          p_reference?: string
        }
        Returns: Json
      }
      get_dashboard_metrics: {
        Args: { p_from?: string; p_to?: string }
        Returns: Json
      }
      get_my_sales: {
        Args: { p_limit?: number }
        Returns: {
          completed_at: string
          payment_method: Database["public"]["Enums"]["payment_method"]
          payment_status: Database["public"]["Enums"]["payment_status"]
          receipt_number: string
          sale_id: string
          status: Database["public"]["Enums"]["sale_status"]
          total: number
        }[]
      }
      get_open_cart: { Args: Record<PropertyKey, never>; Returns: string }
      get_pending_payment_queue: {
        Args: Record<PropertyKey, never>
        Returns: {
          amount: number
          cashier_name: string
          created_at: string
          method: Database["public"]["Enums"]["payment_method"]
          payment_id: string
          receipt_number: string
          reference: string
          sale_id: string
        }[]
      }
      get_product_performance: {
        Args: { p_from?: string; p_to?: string }
        Returns: {
          cost: number
          gross_profit: number
          product_id: string
          product_name: string
          revenue: number
          units_sold: number
        }[]
      }
      get_sales_report: {
        Args: { p_from?: string; p_to?: string }
        Returns: {
          cashier_name: string
          completed_at: string
          cost_total: number
          payment_method: Database["public"]["Enums"]["payment_method"]
          payment_status: Database["public"]["Enums"]["payment_status"]
          receipt_number: string
          sale_id: string
          status: Database["public"]["Enums"]["sale_status"]
          total: number
        }[]
      }
      open_cash_session: { Args: { p_opening_float?: number }; Returns: string }
      request_cart_item_removal: {
        Args: { p_cart_id: string; p_cart_item_id: string; p_reason: string }
        Returns: string
      }
      request_refund: {
        Args: { p_amount: number; p_reason: string; p_sale_id: string }
        Returns: string
      }
      review_cart_removal: {
        Args: { p_approve: boolean; p_note?: string; p_request_id: string }
        Returns: undefined
      }
      review_cash_session: {
        Args: { p_note?: string; p_session_id: string }
        Returns: undefined
      }
      review_refund: {
        Args: {
          p_approve: boolean
          p_note?: string
          p_refund_id: string
          p_refund_method?: Database["public"]["Enums"]["payment_method"]
          p_refund_reference?: string
        }
        Returns: undefined
      }
      set_product_archived: {
        Args: { p_archived: boolean; p_product_id: string }
        Returns: undefined
      }
      set_product_image: {
        Args: { p_image_url: string | null; p_product_id: string }
        Returns: undefined
      }
      set_staff_access: {
        Args: {
          p_is_active: boolean
          p_role: Database["public"]["Enums"]["app_role"]
          p_staff_id: string
        }
        Returns: undefined
      }
      start_cart: { Args: { p_device_id?: string }; Returns: string }
      upsert_category: {
        Args: { p_category_id: string; p_description?: string; p_name: string }
        Returns: string
      }
      upsert_checkout_device: {
        Args: {
          p_assigned_to?: string
          p_device_id: string
          p_device_name: string
          p_is_active?: boolean
        }
        Returns: string
      }
      upsert_product: {
        Args: {
          p_barcode: string
          p_category_id: string
          p_cost_price: number
          p_description: string
          p_initial_stock?: number
          p_name: string
          p_product_id: string
          p_reorder_level: number
          p_selling_price: number
          p_sku: string
          p_supplier_id: string
          p_unit: string
        }
        Returns: string
      }
      upsert_supplier: {
        Args: {
          p_address?: string
          p_contact_name?: string
          p_email?: string
          p_name: string
          p_notes?: string
          p_phone?: string
          p_supplier_id: string
        }
        Returns: string
      }
      verify_sale_payment: {
        Args: {
          p_decision: Database["public"]["Enums"]["payment_status"]
          p_evidence_note?: string
          p_payment_id: string
          p_provider_reference?: string
        }
        Returns: Json
      }
    }
    Enums: {
      app_role: "owner" | "manager" | "supervisor" | "cashier"
      cart_status: "open" | "awaiting_payment" | "completed" | "cancelled"
      payment_method: "cash" | "bank_transfer" | "pos_card" | "other"
      payment_status: "pending" | "confirmed" | "failed" | "refunded"
      product_status: "active" | "archived"
      removal_request_status: "pending" | "approved" | "rejected"
      reservation_status: "active" | "consumed" | "released" | "expired"
      sale_status:
        | "completed"
        | "partially_refunded"
        | "refunded"
        | "voided"
        | "pending_payment"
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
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
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["owner", "manager", "supervisor", "cashier"],
      cart_status: ["open", "awaiting_payment", "completed", "cancelled"],
      payment_method: ["cash", "bank_transfer", "pos_card", "other"],
      payment_status: ["pending", "confirmed", "failed", "refunded"],
      product_status: ["active", "archived"],
      removal_request_status: ["pending", "approved", "rejected"],
      reservation_status: ["active", "consumed", "released", "expired"],
      sale_status: [
        "completed",
        "partially_refunded",
        "refunded",
        "voided",
        "pending_payment",
      ],
    },
  },
} as const
