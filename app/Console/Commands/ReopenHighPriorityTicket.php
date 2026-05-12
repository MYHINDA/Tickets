<?php

namespace App\Console\Commands;

use App\Models\Ticket;
use Illuminate\Console\Attributes\Description;
use Illuminate\Console\Attributes\Signature;
use Illuminate\Console\Command;

#[Signature('app:reopen-high-priority-ticket')]
#[Description('Command description')]
class ReopenHighPriorityTicket extends Command
{
    /**
     * Execute the console command.
     */
    public function handle()
    {
        $on48HoursAgo = now()->subHours(48);

        $affectedRows = Ticket::where('priority', 'high')
            ->where('status', 'in_progress')
            ->where('updated_at', '<', $on48HoursAgo)
            ->update(['status' => 'open']);
        
        $this->info("Reopened $affectedRows high priority tickets that were in progress for more than 48 hours.");
    }
}
