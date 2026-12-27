output "api_endpoint" {
  description = "HTTP API endpoint."
  value       = aws_apigatewayv2_stage.default.invoke_url
}

output "cognito_user_pool_id" {
  description = "Cognito user pool identifier."
  value       = aws_cognito_user_pool.homecircle.id
}

output "cognito_user_pool_client_id" {
  description = "Cognito user pool client identifier."
  value       = aws_cognito_user_pool_client.homecircle.id
}

output "notification_queue_url" {
  description = "Notification queue URL."
  value       = aws_sqs_queue.notifications.id
}
