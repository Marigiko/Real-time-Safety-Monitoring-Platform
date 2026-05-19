# Terraform Remote Backend Configuration
# Stores state in S3 with DynamoDB locking
#
# Usage:
#   terraform init -backend-config="bucket=your-bucket" -backend-config="region=us-east-1"
#
# Or create a backend.tfvars file:
#   terraform init -backend-config=backend.tfvars

terraform {
  backend "s3" {
    bucket         = "rtsp-terraform-state"
    key            = "terraform.tfstate"
    region         = "us-east-1"
    dynamodb_table = "rtsp-terraform-lock"
    encrypt        = true

    # Prevents accidental state deletion
    workspace_key_prefix = "env"
  }
}
