<?php

use Illuminate\Support\Facades\Route;

Route::get('/', function () {
    return view('welcome');
});

/** React Router: כל כתובת שלא נתפסה על ידי route אחר (כולל ‎/tickets וכו׳) */
Route::fallback(function () {
    return view('welcome');
});
