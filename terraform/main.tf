terraform {
  required_version = ">= 1.5.0"

  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 5.0"
    }
  }
}

variable "aws_region" {
  description = "AWS region for EventSaarthi infrastructure"
  type        = string
  default     = "ap-southeast-2"
}

variable "key_name" {
  description = "Existing AWS EC2 key pair name"
  type        = string
  default     = "eventsarthi2"
}

variable "instance_type" {
  description = "EC2 instance size"
  type        = string
  default     = "t3.micro"
}

provider "aws" {
  region = var.aws_region
}

data "aws_ami" "ubuntu_24_04" {
  most_recent = true
  owners      = ["099720109477"]

  filter {
    name   = "name"
    values = ["ubuntu/images/hvm-ssd-gp3/ubuntu-noble-24.04-amd64-server-*"]
  }

  filter {
    name   = "virtualization-type"
    values = ["hvm"]
  }

  filter {
    name   = "architecture"
    values = ["x86_64"]
  }
}

resource "aws_security_group" "eventsaarthi_web_sg" {
  name        = "eventsaarthi-web-sg"
  description = "Security group for EventSaarthi EC2 deployment"

  ingress {
    description = "SSH access"
    from_port   = 22
    to_port     = 22
    protocol    = "tcp"
    cidr_blocks = ["0.0.0.0/0"]
  }

  ingress {
    description = "HTTP web traffic"
    from_port   = 80
    to_port     = 80
    protocol    = "tcp"
    cidr_blocks = ["0.0.0.0/0"]
  }

  ingress {
    description = "HTTPS web traffic"
    from_port   = 443
    to_port     = 443
    protocol    = "tcp"
    cidr_blocks = ["0.0.0.0/0"]
  }

  ingress {
    description = "Backend API (port 5000)"
    from_port   = 5000
    to_port     = 5000
    protocol    = "tcp"
    cidr_blocks = ["0.0.0.0/0"]
  }

  ingress {
    description = "Backend API (port 5001)"
    from_port   = 5001
    to_port     = 5001
    protocol    = "tcp"
    cidr_blocks = ["0.0.0.0/0"]
  }

  egress {
    description = "Allow all outbound traffic"
    from_port   = 0
    to_port     = 0
    protocol    = "-1"
    cidr_blocks = ["0.0.0.0/0"]
  }

  tags = {
    Name    = "eventsaarthi-web-sg"
    Project = "EventSaarthi"
  }
}

resource "aws_instance" "eventsaarthi_web" {
  ami                         = data.aws_ami.ubuntu_24_04.id
  instance_type               = var.instance_type
  key_name                    = var.key_name
  vpc_security_group_ids      = [aws_security_group.eventsaarthi_web_sg.id]
  associate_public_ip_address = true

  root_block_device {
    volume_size = 20
    volume_type = "gp3"
    encrypted   = true
  }

  user_data = <<-EOF
    #!/bin/bash
    set -euxo pipefail
    export DEBIAN_FRONTEND=noninteractive
    apt-get update -y
    apt-get install -y docker.io docker-compose-v2 git curl
    systemctl enable docker
    systemctl start docker
    usermod -aG docker ubuntu
    mkdir -p /home/ubuntu/eventsaarthi/backend
    chown -R ubuntu:ubuntu /home/ubuntu/eventsaarthi
  EOF

  tags = {
    Name    = "eventsaarthi-ec2"
    Project = "EventSaarthi"
  }
}

output "ec2_public_ip" {
  description = "Public IPv4 address of the EventSaarthi EC2 instance"
  value       = aws_instance.eventsaarthi_web.public_ip
}

output "ssh_command" {
  description = "Ready-to-run SSH command for the EC2 instance"
  value       = "ssh -i ~/.ssh/${var.key_name}.pem ubuntu@${aws_instance.eventsaarthi_web.public_ip}"
}

output "frontend_url" {
  description = "Live HTTP URL for the EventSaarthi frontend"
  value       = "http://${aws_instance.eventsaarthi_web.public_ip}"
}

output "backend_health_url" {
  description = "Backend health check endpoint via Nginx proxy"
  value       = "http://${aws_instance.eventsaarthi_web.public_ip}/health"
}
