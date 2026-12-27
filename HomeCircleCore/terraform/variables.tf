variable "project_name" {
  description = "Project name prefix."
  type        = string
  default     = "homecircle"
}

variable "environment" {
  description = "Deployment environment."
  type        = string
  default     = "dev"
}

variable "aws_region" {
  description = "AWS region."
  type        = string
  default     = "us-east-1"
}

variable "lambda_artifact_dir" {
  description = "Directory containing the built lambda artifacts."
  type        = string
  default     = "../app/.bin"
}

variable "database_url" {
  description = "PostgreSQL connection string for the application."
  type        = string
  sensitive   = true
}

variable "idempotency_ttl_hours" {
  description = "Idempotency record TTL in hours."
  type        = number
  default     = 24
}
