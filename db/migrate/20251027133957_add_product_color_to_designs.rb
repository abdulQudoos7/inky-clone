class AddProductColorToDesigns < ActiveRecord::Migration[8.0]
  def change
    add_column :designs, :product_color, :string
  end
end
