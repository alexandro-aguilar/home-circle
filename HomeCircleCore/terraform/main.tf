locals {
  name_prefix = "${var.project_name}-${var.environment}"

  lambda_definitions = {
    create_tenant = {
      function_suffix = "platform-create-tenant"
      handler         = "modules/tenant/interface/handlers/createTenantHandler.handler"
      route_key       = "POST /v1/platform/tenants"
    }
    invite_tenant_admin = {
      function_suffix = "platform-invite-tenant-admin"
      handler         = "modules/tenant/interface/handlers/inviteTenantAdminHandler.handler"
      route_key       = "POST /v1/platform/tenants/{tenantId}/admins/invitations"
    }
    get_current_actor = {
      function_suffix = "admin-get-current-actor"
      handler         = "modules/auth/interface/handlers/getCurrentActorHandler.handler"
      route_key       = "GET /v1/admin/me"
    }
    create_property = {
      function_suffix = "admin-create-property"
      handler         = "modules/property/interface/handlers/createPropertyHandler.handler"
      route_key       = "POST /v1/admin/properties"
    }
    list_properties = {
      function_suffix = "admin-list-properties"
      handler         = "modules/property/interface/handlers/listPropertiesHandler.handler"
      route_key       = "GET /v1/admin/properties"
    }
    update_property = {
      function_suffix = "admin-update-property"
      handler         = "modules/property/interface/handlers/updatePropertyHandler.handler"
      route_key       = "PATCH /v1/admin/properties/{propertyId}"
    }
    create_unit = {
      function_suffix = "admin-create-unit"
      handler         = "modules/property/interface/handlers/createUnitHandler.handler"
      route_key       = "POST /v1/admin/units"
    }
    list_units = {
      function_suffix = "admin-list-units"
      handler         = "modules/property/interface/handlers/listUnitsHandler.handler"
      route_key       = "GET /v1/admin/units"
    }
    update_unit = {
      function_suffix = "admin-update-unit"
      handler         = "modules/property/interface/handlers/updateUnitHandler.handler"
      route_key       = "PATCH /v1/admin/units/{unitId}"
    }
    invite_resident = {
      function_suffix = "admin-invite-resident"
      handler         = "modules/resident/interface/handlers/inviteResidentHandler.handler"
      route_key       = "POST /v1/admin/residents/invitations"
    }
    create_membership = {
      function_suffix = "admin-create-membership"
      handler         = "modules/resident/interface/handlers/createMembershipHandler.handler"
      route_key       = "POST /v1/admin/memberships"
    }
    update_membership = {
      function_suffix = "admin-update-membership"
      handler         = "modules/resident/interface/handlers/updateMembershipHandler.handler"
      route_key       = "PATCH /v1/admin/memberships/{membershipId}"
    }
  }

  lambda_environment = {
    STAGE                       = var.environment
    AWS_REGION                  = var.aws_region
    DATABASE_URL                = var.database_url
    COGNITO_USER_POOL_ID        = aws_cognito_user_pool.homecircle.id
    COGNITO_USER_POOL_CLIENT_ID = aws_cognito_user_pool_client.homecircle.id
    COGNITO_AWS_REGION          = var.aws_region
    AUTH_MODE                   = "cognito"
    IDEMPOTENCY_TTL_HOURS       = tostring(var.idempotency_ttl_hours)
    SQS_NOTIFICATION_QUEUE_URL  = aws_sqs_queue.notifications.id
  }
}

data "archive_file" "lambda_bundle" {
  type        = "zip"
  source_dir  = abspath("${path.module}/${var.lambda_artifact_dir}")
  output_path = "${path.module}/build/homecircle-api.zip"
}

resource "aws_cloudwatch_log_group" "api_lambda" {
  for_each = local.lambda_definitions

  name              = "/aws/lambda/${local.name_prefix}-${each.value.function_suffix}"
  retention_in_days = 14
}

resource "aws_iam_role" "lambda_execution" {
  name = "${local.name_prefix}-lambda-execution"

  assume_role_policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Action = "sts:AssumeRole"
        Effect = "Allow"
        Principal = {
          Service = "lambda.amazonaws.com"
        }
      }
    ]
  })
}

resource "aws_iam_role_policy" "lambda_execution" {
  name = "${local.name_prefix}-lambda-execution"
  role = aws_iam_role.lambda_execution.id

  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Effect = "Allow"
        Action = [
          "logs:CreateLogStream",
          "logs:PutLogEvents"
        ]
        Resource = "*"
      },
      {
        Effect = "Allow"
        Action = [
          "cognito-idp:AdminCreateUser"
        ]
        Resource = aws_cognito_user_pool.homecircle.arn
      },
      {
        Effect = "Allow"
        Action = [
          "sqs:SendMessage"
        ]
        Resource = aws_sqs_queue.notifications.arn
      }
    ]
  })
}

resource "aws_sqs_queue" "notifications_dlq" {
  name = "${local.name_prefix}-notifications-dlq"
}

resource "aws_sqs_queue" "notifications" {
  name = "${local.name_prefix}-notifications"

  redrive_policy = jsonencode({
    deadLetterTargetArn = aws_sqs_queue.notifications_dlq.arn
    maxReceiveCount     = 5
  })
}

resource "aws_cognito_user_pool" "homecircle" {
  name = "${local.name_prefix}-users"

  auto_verified_attributes = ["email"]

  username_attributes = ["email"]

  schema {
    attribute_data_type = "String"
    mutable             = true
    name                = "name"
    required            = false
  }

  password_policy {
    minimum_length    = 12
    require_lowercase = true
    require_numbers   = true
    require_symbols   = true
    require_uppercase = true
  }

  admin_create_user_config {
    allow_admin_create_user_only = true
  }
}

resource "aws_cognito_user_pool_client" "homecircle" {
  name         = "${local.name_prefix}-client"
  user_pool_id = aws_cognito_user_pool.homecircle.id

  explicit_auth_flows = [
    "ALLOW_USER_PASSWORD_AUTH",
    "ALLOW_REFRESH_TOKEN_AUTH",
    "ALLOW_USER_SRP_AUTH"
  ]

  generate_secret = false
}

resource "aws_lambda_function" "api" {
  for_each = local.lambda_definitions

  function_name    = "${local.name_prefix}-${each.value.function_suffix}"
  filename         = data.archive_file.lambda_bundle.output_path
  source_code_hash = data.archive_file.lambda_bundle.output_base64sha256
  role             = aws_iam_role.lambda_execution.arn
  runtime          = "nodejs22.x"
  handler          = each.value.handler
  timeout          = 30

  environment {
    variables = local.lambda_environment
  }

  depends_on = [aws_cloudwatch_log_group.api_lambda]
}

resource "aws_apigatewayv2_api" "homecircle" {
  name          = "${local.name_prefix}-api"
  protocol_type = "HTTP"
}

resource "aws_apigatewayv2_integration" "api" {
  for_each = local.lambda_definitions

  api_id                 = aws_apigatewayv2_api.homecircle.id
  integration_type       = "AWS_PROXY"
  integration_uri        = aws_lambda_function.api[each.key].invoke_arn
  payload_format_version = "2.0"
}

resource "aws_apigatewayv2_route" "api" {
  for_each = local.lambda_definitions

  api_id    = aws_apigatewayv2_api.homecircle.id
  route_key = each.value.route_key
  target    = "integrations/${aws_apigatewayv2_integration.api[each.key].id}"
}

resource "aws_apigatewayv2_stage" "default" {
  api_id      = aws_apigatewayv2_api.homecircle.id
  name        = "$default"
  auto_deploy = true
}

resource "aws_lambda_permission" "api" {
  for_each = local.lambda_definitions

  statement_id  = "AllowExecutionFromApiGateway${replace(title(each.key), "_", "")}"
  action        = "lambda:InvokeFunction"
  function_name = aws_lambda_function.api[each.key].function_name
  principal     = "apigateway.amazonaws.com"
  source_arn    = "${aws_apigatewayv2_api.homecircle.execution_arn}/*/*"
}
