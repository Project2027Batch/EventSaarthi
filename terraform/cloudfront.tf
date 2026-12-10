data "aws_s3_bucket" "prod_existing" {
  bucket = local.prod_bucket_name
}

data "aws_s3_bucket" "dev_existing" {
  bucket = local.dev_bucket_name
}

data "aws_instance" "web_existing" {
  filter {
    name   = "tag:Name"
    values = ["eventsaarthi-ec2"]
  }

  filter {
    name   = "instance-state-name"
    values = ["running"]
  }
}

locals {
  # AWS Managed Policies for CloudFront
  cf_policy_caching_optimized  = "658327ea-f89d-4fab-a63d-7e88639e58f6"
  cf_policy_caching_disabled   = "4135ea2d-6df8-44a3-9df3-4b5a84be39ad"
  cf_origin_all_viewer         = "216adef6-5c7f-47e4-b989-5492eafa07d3"
  cf_response_simple_cors      = "60669652-455b-4ae9-85a4-c4c02393f1ab"
}

# -----------------------------------------------------------------------------
# CloudFront Distribution for Production S3 Media (Edge Cache across India/Asia)
# -----------------------------------------------------------------------------
resource "aws_cloudfront_distribution" "prod_media" {
  enabled             = true
  is_ipv6_enabled     = true
  comment             = "EventSaarthi Production Media CDN"
  price_class         = "PriceClass_200"

  origin {
    domain_name = data.aws_s3_bucket.prod_existing.bucket_regional_domain_name
    origin_id   = "s3-prod-media"
  }

  default_cache_behavior {
    allowed_methods            = ["GET", "HEAD", "OPTIONS"]
    cached_methods             = ["GET", "HEAD"]
    target_origin_id           = "s3-prod-media"
    viewer_protocol_policy     = "redirect-to-https"
    compress                   = true
    cache_policy_id            = local.cf_policy_caching_optimized
    response_headers_policy_id = local.cf_response_simple_cors
  }

  restrictions {
    geo_restriction {
      restriction_type = "none"
    }
  }

  viewer_certificate {
    cloudfront_default_certificate = true
  }

  tags = {
    Name        = "eventsaarthi-prod-media-cdn"
    Environment = "production"
    Project     = "EventSaarthi"
  }
}

# -----------------------------------------------------------------------------
# CloudFront Distribution for Dev/Uploaded S3 Media Bucket
# -----------------------------------------------------------------------------
resource "aws_cloudfront_distribution" "dev_media" {
  enabled             = true
  is_ipv6_enabled     = true
  comment             = "EventSaarthi Dev Media CDN"
  price_class         = "PriceClass_200"

  origin {
    domain_name = data.aws_s3_bucket.dev_existing.bucket_regional_domain_name
    origin_id   = "s3-dev-media"
  }

  default_cache_behavior {
    allowed_methods            = ["GET", "HEAD", "OPTIONS"]
    cached_methods             = ["GET", "HEAD"]
    target_origin_id           = "s3-dev-media"
    viewer_protocol_policy     = "redirect-to-https"
    compress                   = true
    cache_policy_id            = local.cf_policy_caching_optimized
    response_headers_policy_id = local.cf_response_simple_cors
  }

  restrictions {
    geo_restriction {
      restriction_type = "none"
    }
  }

  viewer_certificate {
    cloudfront_default_certificate = true
  }

  tags = {
    Name        = "eventsaarthi-dev-media-cdn"
    Environment = "development"
    Project     = "EventSaarthi"
  }
}

# -----------------------------------------------------------------------------
# CloudFront Distribution for EventSaarthi Web Application (Assets + API Proxy)
# -----------------------------------------------------------------------------
resource "aws_cloudfront_distribution" "web" {
  enabled         = true
  is_ipv6_enabled = true
  comment         = "EventSaarthi Web & API Edge CDN"
  price_class     = "PriceClass_200"

  origin {
    domain_name = data.aws_instance.web_existing.public_dns
    origin_id   = "ec2-eventsaarthi-web"

    custom_origin_config {
      http_port              = 80
      https_port             = 443
      origin_protocol_policy = "http-only"
      origin_ssl_protocols   = ["TLSv1.2"]
    }
  }

  ordered_cache_behavior {
    path_pattern           = "/assets/*"
    allowed_methods        = ["GET", "HEAD", "OPTIONS"]
    cached_methods         = ["GET", "HEAD"]
    target_origin_id       = "ec2-eventsaarthi-web"
    viewer_protocol_policy = "redirect-to-https"
    compress               = true
    cache_policy_id        = local.cf_policy_caching_optimized
  }

  ordered_cache_behavior {
    path_pattern             = "/api/*"
    allowed_methods          = ["DELETE", "GET", "HEAD", "OPTIONS", "PATCH", "POST", "PUT"]
    cached_methods           = ["GET", "HEAD"]
    target_origin_id         = "ec2-eventsaarthi-web"
    viewer_protocol_policy   = "redirect-to-https"
    compress                 = true
    cache_policy_id          = local.cf_policy_caching_disabled
    origin_request_policy_id = local.cf_origin_all_viewer
  }

  ordered_cache_behavior {
    path_pattern             = "/socket.io/*"
    allowed_methods          = ["DELETE", "GET", "HEAD", "OPTIONS", "PATCH", "POST", "PUT"]
    cached_methods           = ["GET", "HEAD"]
    target_origin_id         = "ec2-eventsaarthi-web"
    viewer_protocol_policy   = "redirect-to-https"
    compress                 = false
    cache_policy_id          = local.cf_policy_caching_disabled
    origin_request_policy_id = local.cf_origin_all_viewer
  }

  ordered_cache_behavior {
    path_pattern             = "/health"
    allowed_methods          = ["GET", "HEAD", "OPTIONS"]
    cached_methods           = ["GET", "HEAD"]
    target_origin_id         = "ec2-eventsaarthi-web"
    viewer_protocol_policy   = "redirect-to-https"
    cache_policy_id          = local.cf_policy_caching_disabled
    origin_request_policy_id = local.cf_origin_all_viewer
  }

  default_cache_behavior {
    allowed_methods          = ["GET", "HEAD", "OPTIONS"]
    cached_methods           = ["GET", "HEAD"]
    target_origin_id         = "ec2-eventsaarthi-web"
    viewer_protocol_policy   = "redirect-to-https"
    compress                 = true
    cache_policy_id          = local.cf_policy_caching_disabled
    origin_request_policy_id = local.cf_origin_all_viewer
  }

  restrictions {
    geo_restriction {
      restriction_type = "none"
    }
  }

  viewer_certificate {
    cloudfront_default_certificate = true
  }

  tags = {
    Name        = "eventsaarthi-web-cdn"
    Environment = "production"
    Project     = "EventSaarthi"
  }
}

output "prod_media_cloudfront_url" {
  description = "CloudFront HTTPS CDN base URL for production S3 media"
  value       = "https://${aws_cloudfront_distribution.prod_media.domain_name}"
}

output "dev_media_cloudfront_url" {
  description = "CloudFront HTTPS CDN base URL for dev S3 media"
  value       = "https://${aws_cloudfront_distribution.dev_media.domain_name}"
}

output "web_cloudfront_url" {
  description = "Live HTTPS CloudFront URL for the EventSaarthi web app"
  value       = "https://${aws_cloudfront_distribution.web.domain_name}"
}
