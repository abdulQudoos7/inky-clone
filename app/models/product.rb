class Product < ApplicationRecord
  has_many :designs, dependent: :destroy
  has_one_attached :image # product background

  # Parse customizable areas from JSON if it's a string
  def customizable_areas
    raw = self[:customizable_areas]
    return [] unless raw
    
    if raw.is_a?(String) && !raw.empty?
      JSON.parse(raw)
    elsif raw.is_a?(Array)
      raw
    else
      []
    end
  rescue JSON::ParserError
    []
  end
  
  # Custom setter to ensure arrays are stored as JSON
  def customizable_areas=(value)
    # Only convert to JSON if it's an array
    if value.is_a?(Array)
      self[:customizable_areas] = value.empty? ? '[]' : value.to_json
    elsif value.is_a?(String)
      # If it's already a JSON string, use it directly
      self[:customizable_areas] = value.empty? ? '[]' : value
    else
      self[:customizable_areas] = '[]'
    end
  end
end
