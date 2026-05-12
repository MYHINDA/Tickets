<?php

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

Route::get('/user', function (Request $request) {
    return $request->user();
})->middleware('auth:sanctum');

Route::apiResource('users', \App\Http\Controllers\api\UserController::class);
Route::apiResource('tickets', \App\Http\Controllers\api\TicketController::class);

Route::get('/reports', [\App\Http\Controllers\api\UserController::class, 'report']);
Route::get('/tickets-open', [\App\Http\Controllers\api\TicketController::class, 'getOpenTickets']);