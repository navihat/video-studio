"""Business errors shared by all modules. main.py maps them to HTTP responses once."""


class AppError(Exception):
    status_code = 400


class InvalidInput(AppError):
    """The request is well-formed but cannot be processed (bad audio, empty text...)."""

    status_code = 422


class NotFound(AppError):
    status_code = 404
