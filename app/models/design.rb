class Design < ApplicationRecord
  belongs_to :product
  has_one_attached :preview # PNG generated from canvas
  validates :configuration, presence: true
end
