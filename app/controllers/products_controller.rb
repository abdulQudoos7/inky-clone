class ProductsController < ApplicationController
  before_action :set_product, only: [:show, :edit, :update, :destroy]

  def index
    @products = Product.all
  end

  def show
    @designs = @product.designs.includes(preview_attachment: :blob)
  end

  def new
    @product = Product.new
  end

  def create
    @product = Product.new(product_params)

    if @product.save
      redirect_to @product, notice: 'Product was successfully created.'
    else
      render :new, status: :unprocessable_entity
    end
  end

  def edit
  end

  def update
    if @product.update(product_params)
      redirect_to @product, notice: 'Product was successfully updated.'
    else
      render :edit, status: :unprocessable_entity
    end
  end

  def destroy
    @product.destroy
    redirect_to products_path, notice: 'Product was successfully deleted.'
  end

  private

  def set_product
    @product = Product.find(params[:id])
  end

  def product_params
    # Handle customizable_areas string conversion
    if params[:product][:customizable_areas].is_a?(String)
      begin
        parsed = JSON.parse(params[:product][:customizable_areas])
        params[:product][:customizable_areas] = parsed
      rescue JSON::ParserError
        params[:product][:customizable_areas] = []
      end
    end
    
    # Debug logging
    Rails.logger.info "Product params customizable_areas: #{params[:product][:customizable_areas].inspect}"
    # Permit nested hash keys for customizable_areas, including polygon points
    params.require(:product).permit(
      :title, :description, :image,
      customizable_areas: [:name, :type, :x, :y, :width, :height, { points: [:x, :y] }]
    )
  end
end
