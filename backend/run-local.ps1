$ErrorActionPreference = 'Stop'

$defaultDbUrl = 'jdbc:postgresql://localhost:5432/prepflow'
$dbUrl = Read-Host "PostgreSQL URL [$defaultDbUrl]"
if ([string]::IsNullOrWhiteSpace($dbUrl)) {
    $dbUrl = $defaultDbUrl
}

$dbUsername = Read-Host 'PostgreSQL username [postgres]'
if ([string]::IsNullOrWhiteSpace($dbUsername)) {
    $dbUsername = 'postgres'
}

$securePassword = Read-Host 'PostgreSQL password' -AsSecureString
if ($securePassword.Length -eq 0) {
    throw 'A PostgreSQL password is required.'
}

$passwordPointer = [IntPtr]::Zero
try {
    $passwordPointer = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($securePassword)
    $env:DB_URL = $dbUrl
    $env:DB_USERNAME = $dbUsername
    $env:DB_PASSWORD = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($passwordPointer)

    $jwtSecretPath = Join-Path $PSScriptRoot '.jwt-secret'
    if (Test-Path $jwtSecretPath) {
        $jwtSecret = [IO.File]::ReadAllText($jwtSecretPath).Trim()
        if ([Text.Encoding]::UTF8.GetByteCount($jwtSecret) -lt 32) {
            throw 'The local JWT secret is invalid. Remove backend\.jwt-secret and run this script again to generate a replacement.'
        }
    }
    else {
        $secretBytes = New-Object byte[] 32
        $random = [Security.Cryptography.RandomNumberGenerator]::Create()
        try {
            $random.GetBytes($secretBytes)
        }
        finally {
            $random.Dispose()
        }
        $jwtSecret = [Convert]::ToBase64String($secretBytes)
        [IO.File]::WriteAllText($jwtSecretPath, $jwtSecret, [Text.Encoding]::ASCII)
    }
    $env:JWT_SECRET = $jwtSecret

    Push-Location $PSScriptRoot
    try {
        & .\mvnw.cmd spring-boot:run
        if ($LASTEXITCODE -ne 0) {
            throw "Spring Boot exited with code $LASTEXITCODE."
        }
    }
    finally {
        Pop-Location
    }
}
finally {
    if ($passwordPointer -ne [IntPtr]::Zero) {
        [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($passwordPointer)
    }
    $securePassword.Dispose()
    Remove-Item Env:DB_URL, Env:DB_USERNAME, Env:DB_PASSWORD, Env:JWT_SECRET -ErrorAction SilentlyContinue
}
