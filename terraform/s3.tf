data "aws_caller_identity" "current" {}

locals {
  dev_bucket_name  = "eventsaarthi-dev-media-${data.aws_caller_identity.current.account_id}"
  prod_bucket_name = "eventsaarthi-prod-media-${data.aws_caller_identity.current.account_id}"

  vendor_banner_sources = {
    "venue"          = "${path.module}/../frontend/src/assets/hero-event.jpg"
    "caterer"        = "${path.module}/../frontend/src/assets/vendor-birthday.jpg"
    "decorator"      = "${path.module}/../frontend/src/assets/event-celebration.jpg"
    "photographer"   = "${path.module}/../frontend/src/assets/vendor-photographer.jpg"
    "dj"             = "${path.module}/../frontend/src/assets/event-celebration.jpg"
    "transportation" = "${path.module}/../frontend/src/assets/vendor-guider.jpg"
  }
}

# -----------------------------------------------------------------------------
# Development / Localhost S3 Bucket
# -----------------------------------------------------------------------------
resource "aws_s3_bucket" "dev" {
  bucket        = local.dev_bucket_name
  force_destroy = true

  tags = {
    Name        = "eventsaarthi-dev-media"
    Environment = "development"
    Project     = "EventSaarthi"
  }
}

resource "aws_s3_bucket_ownership_controls" "dev" {
  bucket = aws_s3_bucket.dev.id

  rule {
    object_ownership = "BucketOwnerEnforced"
  }
}

resource "aws_s3_bucket_public_access_block" "dev" {
  bucket = aws_s3_bucket.dev.id

  block_public_acls       = true
  ignore_public_acls      = true
  block_public_policy     = false
  restrict_public_buckets = false
}

resource "aws_s3_bucket_cors_configuration" "dev" {
  bucket = aws_s3_bucket.dev.id

  cors_rule {
    allowed_headers = ["*"]
    allowed_methods = ["GET", "PUT", "POST", "HEAD"]
    allowed_origins = [
      "http://localhost:5173",
      "http://127.0.0.1:5173",
      "http://localhost:3000"
    ]
    expose_headers  = ["ETag"]
    max_age_seconds = 3600
  }
}

resource "aws_s3_bucket_policy" "dev_public_read" {
  bucket     = aws_s3_bucket.dev.id
  depends_on = [aws_s3_bucket_public_access_block.dev]

  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Sid       = "PublicReadDevMedia"
        Effect    = "Allow"
        Principal = "*"
        Action    = ["s3:GetObject"]
        Resource = [
          "${aws_s3_bucket.dev.arn}/vendors/*",
          "${aws_s3_bucket.dev.arn}/categories/*",
          "${aws_s3_bucket.dev.arn}/uploads/*",
          "${aws_s3_bucket.dev.arn}/showcase/*"
        ]
      }
    ]
  })
}

resource "aws_s3_object" "dev_vendor_banners" {
  for_each      = local.vendor_banner_sources
  bucket        = aws_s3_bucket.dev.id
  key           = "vendors/${each.key}/banner.jpg"
  source        = each.value
  etag          = filemd5(each.value)
  content_type  = "image/jpeg"
  cache_control = "public, max-age=31536000, immutable"
}

# -----------------------------------------------------------------------------
# Production S3 Bucket
# -----------------------------------------------------------------------------
resource "aws_s3_bucket" "prod" {
  bucket = local.prod_bucket_name

  tags = {
    Name        = "eventsaarthi-prod-media"
    Environment = "production"
    Project     = "EventSaarthi"
  }
}

resource "aws_s3_bucket_ownership_controls" "prod" {
  bucket = aws_s3_bucket.prod.id

  rule {
    object_ownership = "BucketOwnerEnforced"
  }
}

resource "aws_s3_bucket_public_access_block" "prod" {
  bucket = aws_s3_bucket.prod.id

  block_public_acls       = true
  ignore_public_acls      = true
  block_public_policy     = false
  restrict_public_buckets = false
}

resource "aws_s3_bucket_versioning" "prod" {
  bucket = aws_s3_bucket.prod.id

  versioning_configuration {
    status = "Enabled"
  }
}

resource "aws_s3_bucket_cors_configuration" "prod" {
  bucket = aws_s3_bucket.prod.id

  cors_rule {
    allowed_headers = ["*"]
    allowed_methods = ["GET", "PUT", "POST", "HEAD"]
    allowed_origins = [
      "https://eventsaarthi.cv",
      "https://www.eventsaarthi.cv",
      "http://${aws_instance.eventsaarthi_web.public_ip}",
      "https://${aws_instance.eventsaarthi_web.public_ip}",
      "http://localhost:5173"
    ]
    expose_headers  = ["ETag"]
    max_age_seconds = 3600
  }
}

resource "aws_s3_bucket_policy" "prod_public_read" {
  bucket     = aws_s3_bucket.prod.id
  depends_on = [aws_s3_bucket_public_access_block.prod]

  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Sid       = "PublicReadProdMedia"
        Effect    = "Allow"
        Principal = "*"
        Action    = ["s3:GetObject"]
        Resource = [
          "${aws_s3_bucket.prod.arn}/vendors/*",
          "${aws_s3_bucket.prod.arn}/categories/*",
          "${aws_s3_bucket.prod.arn}/uploads/*",
          "${aws_s3_bucket.prod.arn}/showcase/*"
        ]
      }
    ]
  })
}

resource "aws_s3_object" "prod_vendor_banners" {
  for_each      = local.vendor_banner_sources
  bucket        = aws_s3_bucket.prod.id
  key           = "vendors/${each.key}/banner.jpg"
  source        = each.value
  etag          = filemd5(each.value)
  content_type  = "image/jpeg"
  cache_control = "public, max-age=31536000, immutable"
}

output "dev_s3_bucket" {
  description = "Localhost / development S3 bucket name"
  value       = aws_s3_bucket.dev.bucket
}

output "dev_s3_base_url" {
  description = "Public S3 base URL for localhost / development"
  value       = "https://${aws_s3_bucket.dev.bucket}.s3.${var.aws_region}.amazonaws.com"
}

output "prod_s3_bucket" {
  description = "Production S3 bucket name"
  value       = aws_s3_bucket.prod.bucket
}

output "prod_s3_base_url" {
  description = "Public S3 base URL for production"
  value       = "https://${aws_s3_bucket.prod.bucket}.s3.${var.aws_region}.amazonaws.com"
}
