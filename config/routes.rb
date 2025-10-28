Rails.application.routes.draw do

  resources :products do
    resources :designs, only: [:create, :show, :index, :update]
  end
  root "products#index"

  get "up" => "rails/health#show", as: :rails_health_check
end
