class CreateDesigns < ActiveRecord::Migration[8.0]
  def change
    create_table :designs do |t|
      t.references :product, null: false, foreign_key: true
      t.jsonb :configuration

      t.timestamps
    end
  end
end
