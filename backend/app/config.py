from pydantic_settings import BaseSettings, SettingsConfigDict

class Settings(BaseSettings):
    mongodb_uri: str = "mongodb://localhost:27017"
    jwt_secret: str = "super_secret_key_change_me_in_production"
    jwt_access_expire_minutes: int = 30
    jwt_refresh_expire_days: int = 7
    redis_url: str = "redis://localhost:6379"
    pinecone_api_key: str 
    pinecone_index_name: str 
    openai_api_key: str 

    model_config = SettingsConfigDict(env_file="app/.env", extra="ignore")

    

settings = Settings()
