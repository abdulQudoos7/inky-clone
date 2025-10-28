class DesignsController < ApplicationController
  protect_from_forgery with: :exception

  def index
    product = Product.find(params[:product_id])
    @designs = product.designs.order(created_at: :desc)
    render json: @designs.as_json(methods: [:preview_url])
  end

  def create
    product = Product.find(params[:product_id])
    # design configuration JSON string (from fabric.toJSON())
    config = params.dig(:design, :configuration) || params[:configuration]
    preview_data_url = params.dig(:design, :preview_data_url)

    if config.blank?
      render json: { error: "configuration missing" }, status: :unprocessable_entity and return
    end

    design = product.designs.build(configuration: JSON.parse(config))

    if preview_data_url.present?
      attach_preview_from_data_url(design, preview_data_url)
    end

    if design.save
      render json: { id: design.id, message: "saved", preview_url: url_for(design.preview) }, status: :created
    else
      render json: { errors: design.errors.full_messages }, status: :unprocessable_entity
    end
  end

  def show
    design = Design.find(params[:id])
    render json: { id: design.id, configuration: design.configuration, preview_url: url_for(design.preview) }
  end

  def update
    product = Product.find(params[:product_id])
    design = product.designs.find(params[:id])

    config = params.dig(:design, :configuration)
    preview_data_url = params.dig(:design, :preview_data_url)

    if config.blank?
      render json: { error: "configuration missing" }, status: :unprocessable_entity and return
    end

    design.configuration = JSON.parse(config)

    if preview_data_url.present?
      design.preview.purge if design.preview.attached?
      attach_preview_from_data_url(design, preview_data_url)
    end

    if design.save
      render json: {
        id: design.id,
        message: "updated",
        preview_url: url_for(design.preview),
        created_at: design.created_at.strftime("%b %d, %Y %H:%M") }, status: :ok
    else
      render json: { errors: design.errors.full_messages }, status: :unprocessable_entity
    end
  end


  private

  def attach_preview_from_data_url(design, data_url)
    if data_url =~ /^data:(image\/\w+);base64,(.*)$/
      mime_type = $1
      base64_data = $2
      decoded = Base64.decode64(base64_data)
      io = StringIO.new(decoded)
      # ensure filename has extension based on mime type
      ext = mime_type.split('/').last
      filename = "preview.#{ext}"
      design.preview.attach(io: io, filename: filename, content_type: mime_type)
    end
  end
end
