CREATE TABLE "loyalty_cards" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid,
	"guest_device_id" text,
	"program_slug" text NOT NULL,
	"card_label" text NOT NULL,
	"retailer_name" text,
	"card_number" text NOT NULL,
	"barcode_format" text DEFAULT 'CODE_128' NOT NULL,
	"card_photo_data_url" text,
	"is_active_for_pricing" boolean DEFAULT true NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "loyalty_cards" ADD CONSTRAINT "loyalty_cards_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "loyalty_cards_user_id_idx" ON "loyalty_cards" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "loyalty_cards_guest_device_idx" ON "loyalty_cards" USING btree ("guest_device_id");