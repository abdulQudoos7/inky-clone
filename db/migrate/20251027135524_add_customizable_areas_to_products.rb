class AddCustomizableAreasToProducts < ActiveRecord::Migration[8.0]
  def change
    add_column :products, :customizable_areas, :jsonb
  end
end
